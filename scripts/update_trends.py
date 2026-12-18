#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
실시간 검색어 데이터 갱신 스크립트
  - 순위: Google Trends KR 급상승 검색어 RSS (무료 공개 피드)
  - 요약/기사: Google Trends 제공 기사 + Google News RSS 검색 결과
  - 결과: trends/data/trends.json, trends/data/history.json

외부 패키지 없이 파이썬 표준 라이브러리만 사용합니다.
"""
from __future__ import annotations

import html
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TRENDS_DIR = ROOT / "trends"
DATA_FILE = TRENDS_DIR / "data" / "trends.json"
HISTORY_FILE = TRENDS_DIR / "data" / "history.json"
NOTES_FILE = TRENDS_DIR / "notes.json"

TRENDS_RSS = "https://trends.google.com/trending/rss?geo=KR"
NEWS_RSS = (
    "https://news.google.com/rss/search?q={q}&hl=ko&gl=KR&ceid=KR:ko"
)
UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0 Safari/537.36"
)

KST = timezone(timedelta(hours=9))
WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"]
TRENDS_NS = {"ht": "https://trends.google.com/trending/rss"}

CATEGORY_KEYWORDS = {
    "부동산": [
        "아파트", "매물", "집값", "전세", "월세", "재건축", "분양", "입주",
        "원베일리", "반포", "압구정", "래미안", "부동산", "청약", "임대",
    ],
    "경제": [
        "주식", "증시", "코인", "가상자산", "비트코인", "환율", "금리", "물가",
        "경제", "자산", "투자", "나스닥", "코스피", "코스닥", "매출", "실적",
        "배당", "채권", "유가", "원화", "달러",
    ],
    "스포츠": [
        "축구", "야구", "농구", "배구", "KBO", "MLB", "손흥민", "월드컵",
        "올림픽", "LCK", "쵸비", "프로야구", "선수", "우승", "리그", "경기",
        "골든글러브", "MVP",
    ],
    "연예": [
        "영화", "드라마", "배우", "가수", "아이돌", "예능", "시상식", "컴백",
        "앨범", "방탄", "블랙핑크", "콘서트", "개봉", "이동진", "평론가",
        "OST", "연기",
    ],
    "IT": [
        "AI", "챗GPT", "갤럭시", "아이폰", "반도체", "스마트폰", "테크",
        "로봇", "클라우드", "앱", "업데이트", "보안",
    ],
    "정치": [
        "대통령", "국회", "정부", "여당", "야당", "탄핵", "선거", "장관",
        "의원", "법안", "지지율", "정당",
    ],
    "생활": [
        "날씨", "운세", "미세먼지", "산타", "크리스마스", "분리", "연말",
        "여행", "축제", "행사", "날씨", "기온", "대설", "한파",
    ],
    "사회": [
        "경찰", "검찰", "재판", "사고", "화재", "사건", "병무청", "병역",
        "입영", "군", "감사", "교육", "학교", "병원", "지원금",
    ],
}


# --------------------------------------------------------------------------
# HTTP helpers
# --------------------------------------------------------------------------
def fetch_text(url: str, timeout: int = 20, retries: int = 3) -> str:
    last_err: Exception | None = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(
                url,
                headers={
                    "User-Agent": UA,
                    "Accept": "application/rss+xml, application/xml;q=0.9, */*;q=0.8",
                    "Accept-Language": "ko-KR,ko;q=0.9",
                },
            )
            with urllib.request.urlopen(req, timeout=timeout) as res:
                raw = res.read()
            return raw.decode("utf-8", errors="replace")
        except Exception as exc:  # noqa: BLE001
            last_err = exc
            if attempt < retries - 1:
                time.sleep(1.5 * (attempt + 1))
    raise RuntimeError(f"요청 실패: {url} ({last_err})")


def strip_tags(text: str) -> str:
    return re.sub(r"<[^>]+>", "", html.unescape(text or "")).strip()


def clean_headline(title: str) -> str:
    t = strip_tags(title)
    t = re.sub(r"\s+", " ", t).strip()
    # 양끝 인용부호/대괄호 정리
    t = re.sub(r"^[\[\"'“]+", "", t).strip()
    t = re.sub(r"[\"'”\]]+$", "", t).strip()
    # 말줄임표 뒤 띄어쓰기 정리
    t = re.sub(r"…+", "… ", t)
    t = re.sub(r"\s+", " ", t).strip()
    if t and t[-1] not in ".!?。":
        t += "."
    return t


def parse_date(value: str) -> datetime | None:
    if not value:
        return None
    try:
        dt = parsedate_to_datetime(value)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(KST)
    except Exception:  # noqa: BLE001
        return None


def iso_kst(dt: datetime) -> str:
    return dt.astimezone(KST).replace(microsecond=0).isoformat()


def normalize(text: str) -> str:
    return re.sub(r"\s+", "", (text or "")).lower()


# --------------------------------------------------------------------------
# Google Trends RSS
# --------------------------------------------------------------------------
def fetch_trends() -> list[dict]:
    xml_text = fetch_text(TRENDS_RSS)
    root = ET.fromstring(xml_text)
    items: list[dict] = []
    for node in root.findall("./channel/item"):
        keyword = strip_tags(node.findtext("title") or "")
        if not keyword:
            continue
        news = []
        for n in node.findall("ht:news_item", TRENDS_NS):
            title = strip_tags(n.findtext("ht:news_item_title", namespaces=TRENDS_NS) or "")
            url = (n.findtext("ht:news_item_url", namespaces=TRENDS_NS) or "").strip()
            source = strip_tags(n.findtext("ht:news_item_source", namespaces=TRENDS_NS) or "")
            if not title or not url:
                continue
            news.append(
                {
                    "title": title,
                    "source": source,
                    "url": url,
                    "publishedAt": None,
                    "from": "trends",
                }
            )
        items.append(
            {
                "keyword": keyword,
                "traffic": (node.findtext("ht:approx_traffic", namespaces=TRENDS_NS) or "").strip(),
                "pubDate": node.findtext("pubDate") or "",
                "picture": (node.findtext("ht:picture", namespaces=TRENDS_NS) or "").strip(),
                "pictureSource": strip_tags(
                    node.findtext("ht:picture_source", namespaces=TRENDS_NS) or ""
                ),
                "news": news,
            }
        )
    return items[:10]


# --------------------------------------------------------------------------
# Google News RSS search
# --------------------------------------------------------------------------
def fetch_google_news(keyword: str, limit: int = 8) -> list[dict]:
    """구글 뉴스 RSS 검색. 최신순 상위 몇 개가 아니라, 키워드가 제목에
    직접 들어간 기사를 우선 골라 최신순으로 돌려준다."""
    queries = [f'"{keyword}" when:2d', f'"{keyword}"', keyword]
    seen_queries = set()
    for query in queries:
        if query in seen_queries:
            continue
        seen_queries.add(query)
        url = NEWS_RSS.format(q=urllib.parse.quote_plus(query))
        try:
            xml_text = fetch_text(url, timeout=15, retries=2)
            root = ET.fromstring(xml_text)
        except Exception:  # noqa: BLE001
            continue
        results: list[dict] = []
        for node in root.findall("./channel/item"):
            raw_title = strip_tags(node.findtext("title") or "")
            source = strip_tags(node.findtext("source") or "")
            link = (node.findtext("link") or "").strip()
            if not raw_title or not link:
                continue
            title = raw_title
            suffix = f" - {source}"
            if source and title.endswith(suffix):
                title = title[: -len(suffix)].strip()
            published = parse_date(node.findtext("pubDate") or "")
            score = relevance_score(keyword, title)
            results.append(
                {
                    "title": title,
                    "source": source,
                    "url": link,
                    "publishedAt": iso_kst(published) if published else None,
                    "ts": published.timestamp() if published else 0,
                    "score": score,
                    "from": "news",
                }
            )
        if not results:
            continue
        strong = [r for r in results if r["score"] >= 2]
        if not strong and len(seen_queries) < len(queries):
            # 이 검색어로는 직접 맞는 기사가 없다 → 더 넓은 검색어로 재시도
            continue
        pool = strong if strong else [r for r in results if r["score"] >= 1]
        if not pool:
            pool = results
        pool.sort(key=lambda x: (-x["score"], -x["ts"]))
        pool = pool[:limit]
        for r in pool:
            r.pop("score", None)
            r.pop("ts", None)
        return pool
    return []


def norm_delim(text: str) -> str:
    """공백·문장부호를 구분자 '|'로 바꾼 소문자 문자열."""
    core = re.sub(r"[^0-9a-z가-힣]+", "|", (text or "").lower())
    core = re.sub(r"\|+", "|", core).strip("|")
    return "|" + core + "|"


def relevance_score(keyword: str, title: str) -> int:
    """제목이 키워드와 얼마나 직접 관련 있는지 0~3 점으로 평가."""
    nk = normalize(keyword)
    if not nk or not title:
        return 0
    nt = norm_delim(title)
    pos = nt.find(nk)
    if pos >= 0:
        before = nt[pos - 1] if pos > 0 else "|"
        after = nt[pos + len(nk)] if pos + len(nk) < len(nt) else "|"
        if before == "|" and after == "|":
            return 3 if pos <= 1 else 2
        return 1
    tokens = [normalize(t) for t in re.split(r"\s+", keyword) if len(normalize(t)) >= 2]
    for token in tokens:
        p = nt.find(token)
        if p >= 0:
            before = nt[p - 1] if p > 0 else "|"
            after = nt[p + len(token)] if p + len(token) < len(nt) else "|"
            if before == "|" and after == "|":
                return 2
    return 0


def is_junk(title: str, source: str = "") -> bool:
    t = title.strip()
    if len(t) < 8:
        return True
    if re.match(r"^\[(수다|유머|잡담|질문|정보|뉴스|속보)\]", t) and t.startswith("[수다"):
        return True
    if "ㅋㅋ" in t or "ㅎㅎ" in t:
        return True
    if source.strip().lower().endswith(".vn"):
        return True
    return False


# --------------------------------------------------------------------------
# 요약 / 분류 / 링크
# --------------------------------------------------------------------------
def classify(keyword: str, titles: list[str]) -> str:
    nk = normalize(keyword)
    joined = " ".join(normalize(t) for t in titles)
    best_cat, best_score = "화제", 0
    for cat, words in CATEGORY_KEYWORDS.items():
        score = 0
        for w in words:
            nw = normalize(w)
            if len(nw) < 2:
                if nw and nw in joined:
                    score += 1
                continue
            if nw in nk:
                score += 6
            if nw in joined:
                score += 1
        if score > best_score:
            best_cat, best_score = cat, score
    if best_score <= 2 and re.search(r"[가-힣]{1,4}(군|시|구|읍|면)$", keyword):
        return "지역"
    if best_score == 0:
        return "화제"
    return best_cat


def tidy_title(title: str, max_len: int = 90) -> str:
    t = clean_headline(title)
    if len(t) > max_len:
        t = t[: max_len - 1].rstrip() + "…"
    return t


def build_summary(keyword: str, news: list[dict], note: str | None = None) -> str:
    if note:
        return note.strip()
    if not news:
        return f"'{keyword}' 관련 검색량이 늘며 실시간 검색어에 올랐습니다."
    first = tidy_title(news[0]["title"])
    if len(news) > 1 and len(first) < 26:
        second = tidy_title(news[1]["title"])
        combined = f"{first} {second}"
        if len(combined) <= 110:
            return combined
    return first


def build_links(keyword: str) -> dict:
    q = urllib.parse.quote(keyword)
    return {
        "google": f"https://www.google.com/search?q={q}&hl=ko",
        "naver": f"https://search.naver.com/search.naver?query={q}",
        "news": f"https://news.google.com/search?q={q}&hl=ko&gl=KR&ceid=KR:ko",
        "x": f"https://x.com/search?q={q}&src=typed_query&f=live",
    }


def format_traffic(value: str) -> str:
    m = re.match(r"^(\d[\d,]*)\+?$", value.strip())
    if not m:
        return value.strip()
    try:
        return f"{int(m.group(1).replace(',', '')):,}+"
    except ValueError:
        return value.strip()


def load_json(path: Path):
    try:
        with path.open(encoding="utf-8") as f:
            return json.load(f)
    except Exception:  # noqa: BLE001
        return None


# --------------------------------------------------------------------------
# Main
# --------------------------------------------------------------------------
def main() -> int:
    now = datetime.now(KST)
    today = now.strftime("%Y-%m-%d")
    date_label = f"{now.year}년 {now.month}월 {now.day}일 {WEEKDAYS[now.weekday()]}요일"

    print(f"[trends] 시작 {now.isoformat()}")
    trends = fetch_trends()
    if not trends:
        print("[trends] Google Trends RSS에서 항목을 가져오지 못했습니다.", file=sys.stderr)
        return 1
    print(f"[trends] Google Trends {len(trends)}개 수신")

    notes_doc = load_json(NOTES_FILE) or {}
    notes = notes_doc.get("notes", {}) if notes_doc.get("date") == today else {}

    prev_doc = load_json(DATA_FILE) or {}
    prev_items = prev_doc.get("items", []) if isinstance(prev_doc, dict) else []
    prev_map = {normalize(i.get("keyword", "")): i for i in prev_items if i.get("keyword")}
    has_previous = bool(prev_map)

    out_items: list[dict] = []
    for rank, t in enumerate(trends, 1):
        keyword = t["keyword"]
        gt_news = [n for n in t.get("news", []) if not is_junk(n["title"], n.get("source", ""))]

        gn_news = [
            n for n in fetch_google_news(keyword)
            if not is_junk(n["title"], n.get("source", ""))
        ]
        scored_gn = [(relevance_score(keyword, n["title"]), n) for n in gn_news]
        strong_gn = sorted([(s, n) for s, n in scored_gn if s >= 2], key=lambda x: -x[0])
        weak_gn = [n for s, n in scored_gn if s == 1]

        merged: list[dict] = []
        seen_titles = set()

        def add_news(entry: dict):
            if len(merged) >= 4:
                return
            key = normalize(entry["title"])[:60]
            if not key or key in seen_titles:
                return
            seen_titles.add(key)
            merged.append(
                {
                    "title": entry["title"],
                    "source": entry.get("source", ""),
                    "url": entry.get("url", ""),
                    "publishedAt": entry.get("publishedAt"),
                }
            )

        # 1) 구글 트렌드가 해당 키워드에 붙여 준 기사를 먼저.
        for n in gt_news:
            add_news(n)
        # 2) 부족하면 구글 뉴스 검색에서 제목 앞쪽에 키워드가 온 기사로 채운다.
        #    이미 3건이 있으면 키워드로 시작하는 기사(score 3)만 추가한다.
        for sc, n in strong_gn:
            if len(merged) >= 3 and sc < 3:
                continue
            add_news(n)
        # 3) 그래도 3건이 안 되면 약하게 걸린 검색 결과로 채운다.
        for n in weak_gn:
            if len(merged) >= 3:
                break
            add_news(n)

        merged = merged[:4]
        titles = [n["title"] for n in merged]
        category = classify(keyword, titles)
        summary = build_summary(keyword, merged, notes.get(keyword))

        prev = prev_map.get(normalize(keyword))
        change = None
        delta = 0
        prev_rank = None
        first_seen = iso_kst(now)
        if has_previous:
            if prev is None:
                change = "new"
            else:
                prev_rank = prev.get("rank")
                first_seen = prev.get("firstSeen") or first_seen
                if isinstance(prev_rank, int):
                    delta = prev_rank - rank
                    if delta > 0:
                        change = "up"
                    elif delta < 0:
                        change = "down"
                    else:
                        change = "same"
                else:
                    change = "new"

        sources = ["구글 트렌드"]
        if merged:
            sources.append(f"뉴스 {len(merged)}건")

        links = build_links(keyword)
        if change is None:
            badge = ""
        elif change == "new":
            badge = "NEW"
        elif change == "up":
            badge = f"▲ {abs(delta)}"
        elif change == "down":
            badge = f"▼ {abs(delta)}"
        else:
            badge = "—"

        out_items.append(
            {
                "rank": rank,
                "title": keyword,
                "keyword": keyword,
                "summary": summary,
                "source": "구글 트렌드",
                "sources": sources,
                "url": links["google"],
                "badge": badge,
                "change": change,
                "delta": delta,
                "prev_rank": prev_rank,
                "traffic": t.get("traffic", ""),
                "traffic_label": format_traffic(t.get("traffic", "")),
                "category": category,
                "news_count": len(merged),
                "news": [
                    {
                        "title": n["title"],
                        "source": n.get("source", ""),
                        "url": n.get("url", ""),
                        "published_at": n.get("publishedAt"),
                    }
                    for n in merged
                ],
                "links": links,
                "image": t.get("picture", ""),
                "image_source": t.get("pictureSource", ""),
                "first_seen": first_seen,
            }
        )
        print(f"  {rank}. {keyword} [{category}] news={len(merged)} change={change}")

    data = {
        "updated_at": iso_kst(now),
        "updated_at_kst": now.strftime("%Y-%m-%d %H:%M"),
        "date_label": date_label,
        "weekday": WEEKDAYS[now.weekday()],
        "has_previous": has_previous,
        "source": "Google Trends KR",
        "source_url": TRENDS_RSS,
        "method": "Google Trends KR 급상승 검색어 RSS + Google News RSS",
        "site_url": "https://beef96.github.io/trends/",
        "data_url": "https://beef96.github.io/trends/data/trends.json",
        "item_count": len(out_items),
        "items": out_items,
    }

    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    tmp = DATA_FILE.with_suffix(".json.tmp")
    with tmp.open("w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")
    tmp.replace(DATA_FILE)

    # 히스토리(최근 48개 스냅샷)
    history = load_json(HISTORY_FILE) or []
    if not isinstance(history, list):
        history = []
    snapshot = {
        "at": data["updated_at"],
        "keywords": [
            {"rank": i["rank"], "keyword": i["keyword"], "traffic": i["traffic"]}
            for i in out_items
        ],
    }
    if not history or history[-1].get("keywords") != snapshot["keywords"]:
        history.append(snapshot)
        history = history[-48:]
        with HISTORY_FILE.open("w", encoding="utf-8") as f:
            json.dump(history, f, ensure_ascii=False, indent=2)
            f.write("\n")
    else:
        # 같은 목록이면 시각만 마지막 스냅샷에 반영
        history[-1]["at"] = data["updated_at"]
        with HISTORY_FILE.open("w", encoding="utf-8") as f:
            json.dump(history, f, ensure_ascii=False, indent=2)
            f.write("\n")

    print(f"[trends] 저장 완료: {DATA_FILE.relative_to(ROOT)} ({len(out_items)}개)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
