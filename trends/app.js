/* 실시간 검색어 — BEEF TRENDS (메인 페이지) */
(function () {
  'use strict';

  var DATA_URL = 'data/trends.json';
  var state = { data: null, openRank: null };

  function $(sel, root) { return (root || document).querySelector(sel); }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function safeUrl(url) {
    var u = String(url || '').trim();
    return /^https?:\/\//i.test(u) ? u : '#';
  }

  function pad2(n) {
    var v = parseInt(n, 10);
    if (isNaN(v)) return '00';
    return v < 10 ? '0' + v : String(v);
  }

  function relTime(iso) {
    if (!iso) return '';
    var t = Date.parse(iso);
    if (isNaN(t)) return '';
    var diff = Math.max(0, Date.now() - t);
    var min = Math.floor(diff / 60000);
    if (min < 1) return '방금';
    if (min < 60) return min + '분';
    var hr = Math.floor(min / 60);
    if (hr < 24) return hr + '시간';
    var day = Math.floor(hr / 24);
    if (day < 7) return day + '일';
    var d = new Date(t);
    return (d.getMonth() + 1) + '.' + d.getDate();
  }

  function trafficNum(item) {
    if (!item) return 0;
    var raw = String(item.traffic || item.traffic_label || '').replace(/[^0-9.]/g, '');
    var v = parseFloat(raw);
    return isNaN(v) ? 0 : v;
  }

  // 검색량 구간 차이가 한눈에 보이도록 제곱근 스케일로 0~100% 막대 폭을 계산한다.
  function volumePct(item, max) {
    var v = trafficNum(item);
    if (!v || !max) return 0;
    var ratio = Math.sqrt(v / max);
    return Math.max(8, Math.min(100, Math.round(ratio * 100)));
  }

  function changeText(item) {
    if (!item || !item.change) return '';
    if (item.change === 'new') return 'NEW';
    if (item.change === 'up') return '▲ ' + Math.abs(item.delta || 0);
    if (item.change === 'down') return '▼ ' + Math.abs(item.delta || 0);
    return '';
  }

  function changeBadge(item) {
    if (!item || !item.change) return '';
    if (item.change === 'new') return '<span class="chg new">NEW</span>';
    if (item.change === 'up') return '<span class="chg up" aria-label="' + Math.abs(item.delta) + '계단 상승">▲ ' + Math.abs(item.delta) + '</span>';
    if (item.change === 'down') return '<span class="chg down" aria-label="' + Math.abs(item.delta) + '계단 하락">▼ ' + Math.abs(item.delta) + '</span>';
    return '<span class="sr-only">순위 변동 없음</span>';
  }

  function iconSvg(name, size) {
    var s = size || 13;
    var paths = {
      search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
      news: '<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0V5"/><path d="M18 14h-8M15 18h-5M10 6h8v4h-8z"/>',
      arrow: '<path d="M7 17 17 7M7 7h10v10"/>',
      x: '<path d="M4 4l16 16M20 4 4 20"/>'
    };
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || '') + '</svg>';
  }

  function renderSpotlight(data) {
    var mount = document.getElementById('spotlightMount');
    if (!mount) return;
    var top = data.items && data.items[0];
    if (!top) { mount.innerHTML = ''; return; }

    var hasImage = !!top.image;
    var meta = [];
    if (top.category) meta.push(esc(top.category));
    var vol = top.traffic_label || top.traffic;
    if (vol) meta.push('검색 ' + esc(vol));
    if (top.news_count) meta.push('뉴스 ' + top.news_count + '건');
    var chTxt = changeText(top);
    if (chTxt) meta.push('<span>' + esc(chTxt) + '</span>');
    var metaHtml = meta.map(function (m) { return '<span>' + m + '</span>'; }).join('');

    mount.innerHTML =
      '<article class="spotlight' + (hasImage ? '' : ' no-image') + '">' +
        '<div class="spot-body">' +
          '<div class="spot-top">' +
            '<span class="spot-rank">TOP <b>' + pad2(top.rank || 1) + '</b></span>' +
            '<span class="spot-live"><span class="live-dot" aria-hidden="true"></span>LIVE</span>' +
          '</div>' +
          '<h2 class="spot-keyword">' + esc(top.keyword) + '</h2>' +
          '<p class="spot-summary">' + esc(top.summary) + '</p>' +
          '<div class="spot-meta">' + metaHtml + '</div>' +
          '<div class="spot-actions">' +
            '<a class="btn-primary" href="#item-1" data-open-rank="1">이유·기사 보기 ' + iconSvg('arrow', 12) + '</a>' +
            '<a class="btn-ghost" href="' + esc(safeUrl(top.links && top.links.google)) + '" target="_blank" rel="noopener">구글 검색</a>' +
            '<a class="btn-ghost" href="' + esc(safeUrl(top.links && top.links.naver)) + '" target="_blank" rel="noopener">네이버</a>' +
          '</div>' +
        '</div>' +
        (hasImage ?
          '<figure class="spot-media">' +
            '<img src="' + esc(safeUrl(top.image)) + '" alt="" loading="eager" referrerpolicy="no-referrer" onerror="this.parentNode.style.display=\'none\';this.closest(\'.spotlight\').classList.add(\'no-image\')">' +
            (top.image_source ? '<figcaption>' + esc(top.image_source) + '</figcaption>' : '') +
          '</figure>' : '') +
      '</article>';
  }

  function newsListHtml(item) {
    if (!item.news || !item.news.length) return '';
    var html = '<ul class="news-list">';
    item.news.forEach(function (n) {
      var time = relTime(n.published_at);
      html += '<li><a class="news-link" href="' + esc(safeUrl(n.url)) + '" target="_blank" rel="noopener">' +
        (n.source ? '<span class="src">' + esc(n.source) + '</span>' : '') +
        '<span class="ttl">' + esc(n.title) + '</span>' +
        (time ? '<span class="time">' + esc(time) + '</span>' : '') +
        '</a></li>';
    });
    html += '</ul>';
    return html;
  }

  function linksHtml(item) {
    var l = item.links || {};
    return '<div class="detail-links">' +
      '<a class="qlink primary" href="' + esc(safeUrl(l.google)) + '" target="_blank" rel="noopener">' + iconSvg('search', 12) + '구글</a>' +
      '<a class="qlink" href="' + esc(safeUrl(l.naver)) + '" target="_blank" rel="noopener">' + iconSvg('search', 12) + '네이버</a>' +
      '<a class="qlink" href="' + esc(safeUrl(l.news)) + '" target="_blank" rel="noopener">' + iconSvg('news', 12) + '뉴스</a>' +
      '<a class="qlink" href="' + esc(safeUrl(l.x)) + '" target="_blank" rel="noopener">' + iconSvg('x', 12) + 'X</a>' +
    '</div>';
  }

  function renderList(data) {
    var list = document.getElementById('rankList');
    if (!list) return;
    var items = data.items || [];
    if (!items.length) {
      list.innerHTML = '<li class="rank-item"><div class="error-box">표시할 검색어가 없습니다.</div></li>';
      return;
    }
    var html = '';
    var maxTraffic = items.reduce(function (m, i) { return Math.max(m, trafficNum(i)); }, 0);
    var peakLabel = items.reduce(function (m, i) { return trafficNum(i) > trafficNum(m) ? i : m; }, items[0]);
    var peakVol = peakLabel ? (peakLabel.traffic_label || peakLabel.traffic || '') : '';
    items.forEach(function (item) {
      var open = state.openRank === item.rank;
      // 모든 행이 구글 트렌드라 행마다 반복하면 소음이 된다. 기사 수만 남긴다.
      var sources = (item.sources || [])
        .filter(function (s) { return !/^\s*구글\s*트렌드\s*$/.test(s); })
        .map(function (s) { return '<span class="rank-news">' + esc(s) + '</span>'; })
        .join('<span class="dot">·</span>');
      if (!sources && item.news_count) sources = '<span class="rank-news">뉴스 ' + item.news_count + '건</span>';
      var volLabel = item.traffic_label || item.traffic || '—';
      var pct = volumePct(item, maxTraffic);
      var volTitle = '상대 검색량 ' + volLabel + (peakVol ? ' · 최대 ' + peakVol : '');
      html +=
        '<li class="rank-item' + (open ? ' is-open' : '') + '" data-rank="' + item.rank + '" id="item-' + item.rank + '">' +
          '<button class="rank-row" type="button" aria-expanded="' + (open ? 'true' : 'false') + '" aria-controls="detail-' + item.rank + '" data-rank="' + item.rank + '" id="row-' + item.rank + '">' +
            '<span class="rank-num">' + pad2(item.rank) + '</span>' +
            '<span class="rank-main">' +
              '<span class="rank-title-line">' +
                '<span class="rank-keyword">' + esc(item.keyword) + '</span>' +
                '<span class="rank-cat">' + esc(item.category || '화제') + '</span>' +
              '</span>' +
              '<span class="rank-sub">' + sources + (item.summary ? '<span class="rank-desc">' + esc(item.summary) + '</span>' : '') + '</span>' +
            '</span>' +
            '<span class="rank-chg">' + changeBadge(item) + '</span>' +
            '<span class="rank-vol" title="' + esc(volTitle) + '">' +
              '<span class="rank-traffic">' + esc(volLabel) + '</span>' +
              '<span class="vol-track" aria-hidden="true"><span class="vol-fill" style="width:' + pct + '%"></span></span>' +
            '</span>' +
            '<span class="chevron" aria-hidden="true"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></span>' +
          '</button>' +
          '<div class="rank-detail" id="detail-' + item.rank + '"' + (open ? '' : ' hidden') + '>' +
            '<p class="detail-summary"><strong>WHY</strong>' + esc(item.summary) + '</p>' +
            newsListHtml(item) +
            linksHtml(item) +
          '</div>' +
        '</li>';
    });
    list.innerHTML = html;
  }

  var DIST_TONES = ['#0d0e12', '#4b5260', '#7e8694', '#a9b0bb', '#cdd2da'];

  // 상단 카테고리 분포 미니 인포그래픽 (세그먼트 바 + 범례 + 요약 지표)
  function renderDistribution(data) {
    var bar = document.getElementById('distBar');
    var legend = document.getElementById('distLegend');
    var meta = document.getElementById('distMeta');
    var foot = document.getElementById('distFoot');
    if (!bar || !legend) return;
    var items = data.items || [];
    var total = items.length;
    if (!total) { bar.innerHTML = ''; legend.innerHTML = ''; if (foot) foot.hidden = true; return; }

    var counts = {};
    items.forEach(function (it) {
      var c = String(it.category || '화제').trim() || '화제';
      counts[c] = (counts[c] || 0) + 1;
    });
    var groups = Object.keys(counts).map(function (k) { return { name: k, count: counts[k] }; });
    groups.sort(function (a, b) { return b.count - a.count || a.name.localeCompare(b.name, 'ko'); });

    var distinct = [];
    groups.forEach(function (g) { if (distinct.indexOf(g.count) === -1) distinct.push(g.count); });
    distinct.sort(function (a, b) { return b - a; });
    function toneFor(count) {
      var idx = distinct.indexOf(count);
      return DIST_TONES[Math.min(idx, DIST_TONES.length - 1)];
    }

    var barHtml = '';
    var legHtml = '';
    groups.forEach(function (g) {
      var pct = Math.round(g.count / total * 100);
      var tone = toneFor(g.count);
      var label = g.name + ' ' + g.count + '건 (' + pct + '%)';
      barHtml += '<span class="dist-seg" style="flex:' + g.count + ' 1 0;--seg:' + tone + '" title="' + esc(label) + '"></span>';
      legHtml += '<li><span class="dist-swatch" style="background:' + tone + '"></span>' +
        '<span class="dist-name">' + esc(g.name) + '</span>' +
        '<span class="dist-count">' + g.count + '건</span>' +
        '<span class="dist-pct">' + pct + '%</span></li>';
    });
    bar.innerHTML = barHtml;
    legend.innerHTML = legHtml;
    bar.setAttribute('aria-label', '카테고리 분포 — ' + groups.map(function (g) { return g.name + ' ' + g.count + '건'; }).join(', '));
    if (meta) meta.textContent = 'TOP ' + total + ' · ' + groups.length + '개 분야';

    if (foot) {
      var topCount = groups[0].count;
      var topNames = groups.filter(function (g) { return g.count === topCount; }).map(function (g) { return g.name; });
      var peak = items.reduce(function (a, b) { return trafficNum(b) > trafficNum(a) ? b : a; }, items[0]);
      var facts = [];
      facts.push('<span><em>가장 많은 분야</em><b>' + esc(topNames.join(' · ')) + '</b> ' + topCount + '건</span>');
      if (peak && trafficNum(peak) > 0) {
        facts.push('<span><em>최다 검색량</em><b>' + esc(peak.keyword) + '</b> ' + esc(peak.traffic_label || peak.traffic) + '</span>');
      }
      foot.innerHTML = facts.join('');
      foot.hidden = false;
    }
  }

  function renderMeta(data) {
    var updated = data.updated_at_kst || '';
    var hhmm = updated ? updated.slice(11, 16) : '';
    var he = document.getElementById('headerUpdated');
    if (he) he.textContent = hhmm ? hhmm + ' KST' : '업데이트됨';
    var mu = document.getElementById('metaUpdated');
    if (mu) mu.textContent = hhmm || '—';
    var dl = document.getElementById('dateLabel');
    if (dl) dl.textContent = data.date_label || '오늘의 실시간 검색어';
    var sc = document.getElementById('statCount');
    if (sc) sc.textContent = String((data.items || []).length);
    var sn = document.getElementById('statNews');
    if (sn) sn.textContent = String((data.items || []).reduce(function (a, i) { return a + (i.news_count || 0); }, 0));
    var first = (data.items || [])[0];
    document.title = (first ? first.keyword + ' 외 TOP 10' : 'TOP 10') + ' — 실시간 검색어';
  }

  function bindList() {
    var list = document.getElementById('rankList');
    if (!list || list.dataset.bound === '1') return;
    list.dataset.bound = '1';
    list.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.rank-row') : null;
      if (!btn) return;
      var rank = parseInt(btn.dataset.rank, 10);
      setOpen(state.openRank === rank ? null : rank, true);
    });
  }

  function setOpen(rank, scroll) {
    state.openRank = rank;
    var list = document.getElementById('rankList');
    if (!list) return;

    var items = list.querySelectorAll('.rank-item');
    Array.prototype.forEach.call(items, function (li) {
      var r = parseInt(li.dataset.rank, 10);
      li.classList.toggle('is-open', r === rank);
    });

    var rows = list.querySelectorAll('.rank-row');
    Array.prototype.forEach.call(rows, function (btn) {
      var r = parseInt(btn.dataset.rank, 10);
      var isOpen = r === rank;
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      var detail = document.getElementById('detail-' + r);
      if (detail) detail.hidden = !isOpen;
    });

    if (scroll) {
      if (history.replaceState) {
        var base = location.pathname + location.search;
        history.replaceState(null, '', rank ? base + '#item-' + rank : base);
      }
      if (rank) {
        var li = document.getElementById('item-' + rank);
        if (li) {
          var top = li.getBoundingClientRect().top + window.pageYOffset - 70;
          window.scrollTo({ top: top, behavior: 'smooth' });
        }
      }
    }
  }

  function render(data) {
    state.data = data;
    renderMeta(data);
    renderDistribution(data);
    renderSpotlight(data);
    renderList(data);
    bindList();
    if (state.openRank) {
      setOpen(state.openRank, false);
    } else {
      var m = /^#item-(\d+)$/.exec(location.hash || '');
      if (m) {
        var r = parseInt(m[1], 10);
        if (r >= 1 && r <= 10) {
          state.openRank = r;
          setOpen(r, false);
          // 앱·공유 링크로 #item-N에 바로 들어오면 해당 순위가 보이게 맞춘다
          var target = document.getElementById('item-' + r);
          if (target) {
            window.scrollTo({ top: target.getBoundingClientRect().top + window.pageYOffset - 70, behavior: 'auto' });
          }
        }
      }
    }

    // 상단 1위 카드의 '이유·기사 보기' 링크
    var openLink = document.querySelector('[data-open-rank="1"]');
    if (openLink) {
      openLink.addEventListener('click', function (e) {
        e.preventDefault();
        setOpen(1, true);
      });
    }
  }

  function showError(err) {
    var list = document.getElementById('rankList');
    if (list) {
      list.innerHTML = '<li class="rank-item"><div class="error-box"><strong>실시간 검색어를 불러오지 못했습니다.</strong>잠시 후 새로고침해 주세요.</div></li>';
    }
    var he = document.getElementById('headerUpdated');
    if (he) he.textContent = '연결 실패';
    console.error('[trends] load failed', err);
  }

  function load() {
    fetch(DATA_URL + '?v=' + Date.now(), { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(render)
      .catch(showError);
  }

  function bindCopy() {
    var btn = document.getElementById('copyEmbed');
    var pre = document.getElementById('embedSnippet');
    if (!btn || !pre) return;
    btn.addEventListener('click', function () {
      var text = pre.textContent;
      var done = function () {
        btn.classList.add('copied');
        var label = btn.querySelector('span');
        if (label) label.textContent = '복사됨';
        setTimeout(function () {
          btn.classList.remove('copied');
          if (label) label.textContent = '복사';
        }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(fallback);
      } else {
        fallback();
      }
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); done(); } catch (e) { /* noop */ }
        document.body.removeChild(ta);
      }
    });
  }

  function handleHash() {
    var m = /^#item-(\d+)$/.exec(location.hash || '');
    if (m) {
      var r = parseInt(m[1], 10);
      if (r >= 1 && r <= 10) { state.openRank = r; setOpen(r, false); }
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    bindCopy();
    load();
    // 5분마다 조용히 새 데이터로 교체
    setInterval(function () {
      fetch(DATA_URL + '?v=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) { if (d && d.items) render(d); })
        .catch(function () {});
    }, 5 * 60 * 1000);
  });

  window.addEventListener('hashchange', handleHash);
  window.__trendsHandleHash = handleHash;
})();
