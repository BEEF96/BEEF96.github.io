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

  function relTime(iso) {
    if (!iso) return '';
    var t = Date.parse(iso);
    if (isNaN(t)) return '';
    var diff = Math.max(0, Date.now() - t);
    var min = Math.floor(diff / 60000);
    if (min < 1) return '방금 전';
    if (min < 60) return min + '분 전';
    var hr = Math.floor(min / 60);
    if (hr < 24) return hr + '시간 전';
    var day = Math.floor(hr / 24);
    if (day < 7) return day + '일 전';
    var d = new Date(t);
    return (d.getMonth() + 1) + '.' + d.getDate();
  }

  function changeBadge(item) {
    if (!item || !item.change) return '';
    if (item.change === 'new') return '<span class="chg new">NEW</span>';
    if (item.change === 'up') return '<span class="chg up" aria-label="' + Math.abs(item.delta) + '계단 상승">▲ ' + Math.abs(item.delta) + '</span>';
    if (item.change === 'down') return '<span class="chg down" aria-label="' + Math.abs(item.delta) + '계단 하락">▼ ' + Math.abs(item.delta) + '</span>';
    return '<span class="chg same" aria-label="순위 변동 없음">—</span>';
  }

  function iconSvg(name) {
    var paths = {
      search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
      news: '<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0V5"/><path d="M18 14h-8M15 18h-5M10 6h8v4h-8z"/>',
      arrow: '<path d="M7 17 17 7M7 7h10v10"/>',
      x: '<path d="M4 4l16 16M20 4 4 20"/>'
    };
    return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || '') + '</svg>';
  }

  function renderSpotlight(data) {
    var mount = document.getElementById('spotlightMount');
    if (!mount) return;
    var top = data.items && data.items[0];
    if (!top) { mount.innerHTML = ''; return; }

    var hasImage = !!top.image;
    var tags = '<span class="pill-dark">' + esc(top.category || '화제') + '</span>';
    (top.sources || []).forEach(function (s) {
      tags += '<span class="pill-dark">' + esc(s) + '</span>';
    });
    if (top.change) {
      var chTxt = top.change === 'new' ? 'NEW' : (top.change === 'up' ? '▲ ' + Math.abs(top.delta) : (top.change === 'down' ? '▼ ' + Math.abs(top.delta) : '변동 없음'));
      tags += '<span class="pill-dark">' + esc(chTxt) + '</span>';
    }

    mount.innerHTML =
      '<article class="spotlight' + (hasImage ? '' : ' no-image') + '">' +
        '<div class="spotlight-body">' +
          '<span class="spot-kicker"><span class="live-dot" aria-hidden="true"></span>TOP 1 · 지금 가장 많이 찾는 검색어</span>' +
          '<h2 class="spot-keyword">' + esc(top.keyword) + '</h2>' +
          '<p class="spot-summary">' + esc(top.summary) + '</p>' +
          '<div class="spot-tags">' + tags + '</div>' +
          '<div class="spot-actions">' +
            '<a class="btn-light" href="#item-1" data-open-rank="1">요약·기사 보기</a>' +
            '<a class="btn-outline-light" href="' + esc(safeUrl(top.links && top.links.google)) + '" target="_blank" rel="noopener">구글에서 검색 ' + iconSvg('arrow') + '</a>' +
            '<a class="btn-outline-light" href="' + esc(safeUrl(top.links && top.links.naver)) + '" target="_blank" rel="noopener">네이버에서 검색</a>' +
          '</div>' +
        '</div>' +
        (hasImage ?
          '<figure class="spotlight-media">' +
            '<img src="' + esc(safeUrl(top.image)) + '" alt="" loading="eager" referrerpolicy="no-referrer" onerror="this.parentNode.style.display=\'none\';this.closest(\'.spotlight\').classList.add(\'no-image\')">' +
            (top.image_source ? '<figcaption>' + esc(top.image_source) + ' 이미지</figcaption>' : '') +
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
      '<a class="qlink primary" href="' + esc(safeUrl(l.google)) + '" target="_blank" rel="noopener">' + iconSvg('search') + ' 구글 검색</a>' +
      '<a class="qlink" href="' + esc(safeUrl(l.naver)) + '" target="_blank" rel="noopener">' + iconSvg('search') + ' 네이버 검색</a>' +
      '<a class="qlink" href="' + esc(safeUrl(l.news)) + '" target="_blank" rel="noopener">' + iconSvg('news') + ' 구글 뉴스</a>' +
      '<a class="qlink" href="' + esc(safeUrl(l.x)) + '" target="_blank" rel="noopener">' + iconSvg('x') + ' X에서 보기</a>' +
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
    items.forEach(function (item) {
      var open = state.openRank === item.rank;
      var sources = (item.sources || []).map(esc).join(' · ');
      html +=
        '<li class="rank-item" data-rank="' + item.rank + '" id="item-' + item.rank + '">' +
          '<button class="rank-row" type="button" aria-expanded="' + (open ? 'true' : 'false') + '" aria-controls="detail-' + item.rank + '" data-rank="' + item.rank + '" id="row-' + item.rank + '">' +
            '<span class="rank-num">' + item.rank + '</span>' +
            '<span class="rank-main">' +
              '<span class="rank-title-line">' +
                '<span class="rank-keyword">' + esc(item.keyword) + '</span>' +
                changeBadge(item) +
                '<span class="chip">' + esc(item.category || '화제') + '</span>' +
              '</span>' +
              '<span class="rank-sub">' +
                '<span>' + sources + '</span>' +
              '</span>' +
            '</span>' +
            '<span class="rank-traffic"><small>검색</small> ' + esc(item.traffic_label || item.traffic || '—') + '</span>' +
            '<span class="chevron" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></span>' +
          '</button>' +
          '<div class="rank-detail" id="detail-' + item.rank + '"' + (open ? '' : ' hidden') + '>' +
            '<p class="detail-summary"><strong>왜 뜸</strong>' + esc(item.summary) + '</p>' +
            newsListHtml(item) +
            linksHtml(item) +
          '</div>' +
        '</li>';
    });
    list.innerHTML = html;
  }

  function renderMeta(data) {
    var updated = data.updated_at_kst || '';
    var hhmm = updated ? updated.slice(11, 16) : '';
    var he = document.getElementById('headerUpdated');
    if (he) he.textContent = hhmm ? hhmm + ' 기준' : '업데이트됨';
    var mu = document.getElementById('metaUpdated');
    if (mu) mu.textContent = updated || '—';
    var dl = document.getElementById('dateLabel');
    if (dl) dl.textContent = (data.date_label || '오늘의 실시간 검색어') + ' · 실시간 검색어';
    var sc = document.getElementById('statCount');
    if (sc) sc.textContent = String((data.items || []).length);
    var sn = document.getElementById('statNews');
    if (sn) sn.textContent = String((data.items || []).reduce(function (a, i) { return a + (i.news_count || 0); }, 0));
    document.title = '실시간 검색어 TOP ' + ((data.items || [])[0] ? (data.items[0].keyword + ' 외') : '10') + ' — 사라진 실검, 눈치 없이 다시 켭니다';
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
    var rows = list.querySelectorAll('.rank-row');
    rows.forEach(function (btn) {
      var r = parseInt(btn.dataset.rank, 10);
      var isOpen = r === rank;
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      var detail = document.getElementById('detail-' + r);
      if (detail) detail.hidden = !isOpen;
    });
    if (rank && scroll) {
      var li = document.getElementById('item-' + rank);
      if (li) {
        var top = li.getBoundingClientRect().top + window.pageYOffset - 72;
        window.scrollTo({ top: top, behavior: 'smooth' });
      }
    }
  }

  function render(data) {
    state.data = data;
    renderMeta(data);
    renderSpotlight(data);
    renderList(data);
    bindList();
    if (state.openRank) {
      setOpen(state.openRank, false);
    } else {
      var m = /^#item-(\d+)$/.exec(location.hash || '');
      if (m) {
        var r = parseInt(m[1], 10);
        if (r >= 1 && r <= 10) { state.openRank = r; setOpen(r, false); }
      }
    }

    // 상단 1위 요약의 '요약·기사 보기' 링크
    var openLink = document.querySelector('[data-open-rank="1"]');
    if (openLink) {
      openLink.addEventListener('click', function (e) {
        e.preventDefault();
        setOpen(1, true);
        if (history.replaceState) history.replaceState(null, '', '#item-1');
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
        if (label) label.textContent = '복사됨!';
        setTimeout(function () {
          btn.classList.remove('copied');
          if (label) label.textContent = '스니펫 복사';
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
