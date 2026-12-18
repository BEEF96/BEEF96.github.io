# 실시간 검색어 · BEEF TRENDS

구글 트렌드 KR 급상승 검색어 RSS와 구글 뉴스 RSS를 합쳐, 지금 뜨는 검색어 TOP 10과
순위 변동·한 줄 요약·관련 기사를 보여주는 정적 사이트입니다.

- 라이브: https://beef96.github.io/trends/
- **데이터 JSON(고정 경로): https://beef96.github.io/trends/data/trends.json**
- 위젯 스크립트: https://beef96.github.io/trends/widget.js
- 히스토리: `trends/data/history.json` (최근 48개 스냅샷)

## 화면 디자인

- 화이트 에디토리얼 인포그래픽. 깨끗한 화이트/오프화이트 바탕(`--bg #ffffff`, `--surface-2 #f7f8fa`)에
  블랙(`--black #0d0e12`)은 1위 스포트라이트 카드·상단 지표 룰·1위 넘버칩·버튼·코드 블록 등
  포인트에만 절제해 쓰고, 나머지는 1px 헤어라인 보더(`rgba(15,23,42,.09)`)로 가볍게 구분합니다.
  포인트 컬러는 에메랄드 라이브 도트(`#10b981`) 하나만 아주 얇게 씁니다.
- 상단 히어로 아래에 **카테고리 분포** 미니 인포그래픽(세그먼트 바 + 범례 + 가장 많은 분야/최다 검색량)을 두고,
  1~10위 각 행마다 **상대 검색량 막대 게이지**(제곱근 스케일, 최대값=100%)와 모노 수치(`1,000+`, `뉴스 4건`)를 정렬합니다.
  막대는 `app.js`의 `volumePct()`에서 계산하며 `data/trends.json` 스키마는 그대로입니다.
- 리스트 행(`#row-N`)을 누르면 `#detail-N`이 열리고 주소에 `#item-N`이 붙습니다. 앱 WebView가 쓰는
  앵커 규칙이라 클래스·id 이름은 바꾸지 마세요.
- 사진은 1위 카드의 오른쪽에만 모노크롬으로 깔고, 900px 이하에서는 감춥니다.
- `og-image.png`는 같은 톤(1200×630, 2x)으로 다시 뽑아 둔 공유 이미지입니다.

## 자동 갱신 구조

```
scripts/update_trends.py              # 표준 라이브러리만 사용, pip 설치 없음
  ├─ Google Trends KR RSS  https://trends.google.com/trending/rss?geo=KR
  ├─ Google News RSS 검색  https://news.google.com/rss/search?q=...
  ├─ 순위 변동 계산 (직전 trends/data/trends.json과 비교)
  └─ trends/data/trends.json, trends/data/history.json 갱신 후 커밋·푸시
```

### 현재 운영 방식 (30분마다)
GitHub App 토큰에 `workflows` 스코프가 없어 `.github/workflows/` 파일은 푸시할 수 없습니다.
그래서 같은 스크립트를 Pickle 예약 작업(`scheduled-actions/📈-실시간-검색어-데이터-갱신`)이
30분마다 실행해 데이터 파일만 커밋·푸시합니다.

### GitHub Actions로 옮기려면
1. `trends/update-trends.workflow.yml`을 저장소의 `.github/workflows/update-trends.yml`로 복사해 커밋합니다.
   (GitHub 웹 UI에서 `Add file → Create new file`로 붙여 넣거나, GitHub App 설치에 `Workflows` 권한을 준 뒤 푸시)
2. Actions 탭에서 `Update realtime trends` → `Run workflow`로 한 번 돌려 확인합니다.
3. 확인되면 Pickle 예약 작업 `📈-실시간-검색어-데이터-갱신`을 일시정지합니다.

수동으로 한 번 돌리려면:

```bash
python3 scripts/update_trends.py
```

## 데이터 JSON 구조 (`trends/data/trends.json`)

안드로이드 앱·홈 화면 위젯에서 바로 읽어 가는 파일입니다. GitHub Pages가
`Access-Control-Allow-Origin: *`를 보내므로 웹에서도 그대로 fetch할 수 있습니다.

```json
{
  "updated_at": "2026-12-18T12:25:00+09:00",
  "updated_at_kst": "2026-12-18 12:25",
  "date_label": "2026년 12월 18일 금요일",
  "weekday": "금",
  "has_previous": false,
  "source": "Google Trends KR",
  "source_url": "https://trends.google.com/trending/rss?geo=KR",
  "method": "Google Trends KR 급상승 검색어 RSS + Google News RSS",
  "site_url": "https://beef96.github.io/trends/",
  "data_url": "https://beef96.github.io/trends/data/trends.json",
  "item_count": 10,
  "items": [
    {
      "rank": 1,
      "title": "빅테크",
      "keyword": "빅테크",
      "summary": "중국 빅테크 3사가 삼성전자·SK하이닉스에 메모리 장기계약 물량 축소를 요청하고 있다는 보도가 나왔습니다.",
      "source": "구글 트렌드",
      "sources": ["구글 트렌드", "뉴스 4건"],
      "url": "https://www.google.com/search?q=%EB%B9%85%ED%85%8C%ED%81%AC&hl=ko",
      "badge": "",
      "change": null,
      "delta": 0,
      "prev_rank": null,
      "traffic": "1000+",
      "traffic_label": "1,000+",
      "category": "IT",
      "news_count": 4,
      "news": [
        {
          "title": "…",
          "source": "연합뉴스",
          "url": "https://...",
          "published_at": "2026-12-18T11:40:00+09:00"
        }
      ],
      "links": {
        "google": "https://www.google.com/search?q=...",
        "naver": "https://search.naver.com/search.naver?query=...",
        "news": "https://news.google.com/search?q=...",
        "x": "https://x.com/search?q=..."
      },
      "image": "https://encrypted-tbn3.gstatic.com/...",
      "image_source": "연합뉴스",
      "first_seen": "2026-12-18T12:25:00+09:00"
    }
  ]
}
```

### 필드 요약

| 필드 | 설명 |
| --- | --- |
| `updated_at` | 갱신 시각 (ISO 8601, KST `+09:00`) |
| `updated_at_kst` | 사람이 읽기 좋은 KST 시각 (`YYYY-MM-DD HH:MM`) |
| `items[].rank` | 1~10 순위 (Google Trends KR 제공 순서) |
| `items[].title` | 검색어. 앱에서 바로 쓰는 대표 제목 (`keyword`와 동일) |
| `items[].summary` | 왜 떴는지 한 줄 요약 |
| `items[].source` | 대표 출처 태그 (`구글 트렌드`) |
| `items[].sources` | 출처 태그 배열 (`구글 트렌드`, `뉴스 N건`) |
| `items[].url` | 키워드 구글 검색 링크 (앱에서 '더 보기'용) |
| `items[].badge` | 순위 변동 배지: `▲ 2`, `▼ 1`, `NEW`, `—`, 첫 집계면 `""` |
| `items[].change` | `up` / `down` / `new` / `same` / `null` |
| `items[].delta` | 직전 순위와의 차이 (양수=상승) |
| `items[].traffic` / `traffic_label` | 구글 트렌드 검색량 구간 (`1000+` / `1,000+`) |
| `items[].category` | 추정 카테고리 (`경제`, `연예`, `스포츠`, `IT`, `부동산`, `사회`, `생활`, `지역`, `정치`, `화제`) |
| `items[].news` | 관련 기사 최대 4건 (`title`, `source`, `url`, `published_at`) |
| `items[].links` | 구글·네이버·구글 뉴스·X 검색 링크 |
| `items[].image` / `image_source` | 구글 트렌드 제공 대표 이미지와 출처 |
| `items[].first_seen` | 이 키워드가 처음 목록에 들어온 시각 |

## 페이지 구성

- `trends/index.html` — 메인 페이지 (TOP 10, 1위 스포트라이트, 위젯 미리보기)
- `trends/styles.css` — 메인 스타일 (화이트 베이스 + 블랙 포인트)
- `trends/app.js` — 데이터 렌더링, 아코디언, 스니펫 복사
- `trends/widget.js` — 재사용 가능한 `<beef-trends>` 웹 컴포넌트 (Shadow DOM)
- `trends/embed.html` — iframe용 페이지 (`?limit=5&theme=auto&summary=true`)
- `trends/notes.json` — 특정 날짜의 키워드에 수동으로 다듬은 한 줄 요약 (선택)
- `trends/data/trends.json` — 현재 데이터 (앱·위젯 공용)
- `trends/data/history.json` — 스냅샷 기록

## 위젯 붙이는 법

### 1) 스크립트 한 줄 (권장)

```html
<beef-trends limit="5" theme="auto"></beef-trends>
<script src="https://beef96.github.io/trends/widget.js" async></script>
```

| 속성 | 값 | 설명 |
| --- | --- | --- |
| `limit` | `1`~`10` (기본 `5`) | 표시할 순위 개수 |
| `theme` | `auto` / `light` / `dark` | `auto`·`light`는 화이트 테마(사이트 기본), `dark`는 다크 테마 |
| `summary` | `true` / `false` | 키워드 클릭 시 한 줄 요약 표시 (기본 `true`) |

- Shadow DOM으로 렌더링하므로 페이지의 CSS와 서로 영향을 주지 않습니다.
- 키워드를 누르면 요약과 구글·네이버·X 바로가기가 열립니다.
- 데이터는 `widget.js` 옆의 `data/trends.json`을 5분 단위로 읽습니다.

### 2) iframe

```html
<iframe src="https://beef96.github.io/trends/embed.html?limit=5&theme=auto"
        title="실시간 검색어" style="width:100%;max-width:420px;height:430px;border:0"
        loading="lazy"></iframe>
<script>
  window.addEventListener('message', function (e) {
    if (e.data && e.data.type === 'beef-trends-height') {
      document.querySelector('iframe[title="실시간 검색어"]').style.height = e.data.height + 'px';
    }
  });
</script>
```

## 데이터 규칙

- 순위: Google Trends KR RSS가 제공하는 순서를 그대로 사용합니다.
- 검색량: `ht:approx_traffic` 값(예: `1,000+`)으로 구글 트렌드의 구간 추정치입니다.
- 뉴스: 구글 트렌드가 키워드에 붙여 준 기사를 먼저 쓰고, 부족하면 구글 뉴스 검색에서
  제목 앞쪽에 키워드가 온 기사로 채웁니다.
- 변동 표시: 직전 스냅샷과 비교해 `▲ n` / `▼ n` / `NEW` / `—`. 첫 실행에는 직전 데이터가 없어 비워 둡니다.
- 요약: `trends/notes.json`에 해당 날짜의 수동 요약이 있으면 그 문장을, 없으면 가장 관련성 높은 최신 기사 제목을 정리해 사용합니다.

## worklife-calc 적용 검토

- 같은 도메인(`beef96.github.io`)이라 기술적으로는 위 스니펫 그대로 바로 붙일 수 있습니다.
- 다만 직장인 계산소는 현재 애드센스 심사가 `준비 중`이고 계산기라는 주제가 뚜렷한 사이트라,
  연예·스포츠 키워드가 섞이는 실검 위젯을 지금 본문에 넣으면 주제 연관성이 떨어져 심사에 불리할 수 있습니다.
- 그래서 이번에는 worklife-calc 본문을 건드리지 않았고, 대신 `beef96.github.io` 홈 허브에 실시간 검색어 카드를 추가했습니다.
- 나중에 붙인다면 위치는 worklife-calc 홈의 가이드 섹션 아래(또는 별도 `/trends/` 링크 페이지)가 자연스럽습니다.
