/*!
 * 실시간 검색어 위젯 — BEEF TRENDS
 * 사용법:
 *   <beef-trends limit="5" theme="auto"></beef-trends>
 *   <script src="https://beef96.github.io/trends/widget.js" async></script>
 * 옵션: limit(1~10, 기본 5), theme(auto|light|dark), summary(true|false)
 */
(function () {
  'use strict';

  var CURRENT = document.currentScript;
  var SCRIPT_SRC = CURRENT && CURRENT.src ? CURRENT.src : 'https://beef96.github.io/trends/widget.js';
  var DATA_URL = new URL('data/trends.json', SCRIPT_SRC).href;
  var SITE_URL = new URL('./', SCRIPT_SRC).href;
  var shared = null;

  function loadData() {
    if (shared) return shared;
    shared = fetch(DATA_URL + '?v=' + Date.now(), { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .catch(function (err) {
        shared = null;
        throw err;
      });
    return shared;
  }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function safeUrl(url) {
    var u = String(url || '').trim();
    return /^https?:\/\//i.test(u) ? u : '#';
  }

  function badge(item) {
    if (!item.change) return '';
    if (item.change === 'new') return '<span class="chg new">NEW</span>';
    if (item.change === 'up') return '<span class="chg up">▲' + Math.abs(item.delta) + '</span>';
    if (item.change === 'down') return '<span class="chg down">▼' + Math.abs(item.delta) + '</span>';
    return '<span class="chg same">—</span>';
  }

  var CSS = [
    ':host{',
    '  --w-bg:#ffffff; --w-bg2:#faf9f7; --w-ink:#151619; --w-ink2:#3c3f46; --w-muted:#757a84;',
    '  --w-faint:#a6aab3; --w-line:#e7e4de; --w-accent:#ff4d2e; --w-accent-soft:#fff0ec;',
    '  --w-up:#e0361f; --w-down:#2563eb;',
    '  display:block; width:100%; color:var(--w-ink);',
    '  font-family:"Pretendard Variable",Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;',
    '  font-size:14px; line-height:1.55; letter-spacing:-.01em; word-break:keep-all;',
    '  -webkit-font-smoothing:antialiased; text-align:left;',
    '}',
    ':host([data-theme="dark"]){',
    '  --w-bg:#17181b; --w-bg2:#1c1d21; --w-ink:#f2f1ee; --w-ink2:#cbcdd2; --w-muted:#9a9fa8;',
    '  --w-faint:#6c717a; --w-line:#2a2c31; --w-accent:#ff5a3c; --w-accent-soft:#2a1914;',
    '  --w-up:#ff6b52; --w-down:#6ea0ff;',
    '}',
    '@media (prefers-color-scheme: dark){',
    '  :host(:not([data-theme="light"])){',
    '    --w-bg:#17181b; --w-bg2:#1c1d21; --w-ink:#f2f1ee; --w-ink2:#cbcdd2; --w-muted:#9a9fa8;',
    '    --w-faint:#6c717a; --w-line:#2a2c31; --w-accent:#ff5a3c; --w-accent-soft:#2a1914;',
    '    --w-up:#ff6b52; --w-down:#6ea0ff;',
    '  }',
    '}',
    '*{box-sizing:border-box}',
    '.box{background:var(--w-bg); border:1px solid var(--w-line); border-radius:18px; overflow:hidden; box-shadow:0 1px 2px rgba(20,20,20,.03), 0 10px 28px rgba(20,20,20,.05);}',
    '.head{display:flex; align-items:center; justify-content:space-between; gap:10px; padding:14px 16px 12px; border-bottom:1px solid var(--w-line);}',
    '.brand{display:inline-flex; align-items:center; gap:8px; font-weight:800; font-size:15px; letter-spacing:-.04em; color:var(--w-ink); text-decoration:none;}',
    '.mark{width:24px; height:24px; border-radius:8px; background:var(--w-ink); color:var(--w-bg); display:grid; place-items:center; flex:0 0 auto;}',
    '.mark svg{width:14px; height:14px}',
    '.updated{display:inline-flex; align-items:center; gap:6px; font-size:11px; font-weight:600; color:var(--w-muted); font-variant-numeric:tabular-nums; white-space:nowrap;}',
    '.dot{width:6px; height:6px; border-radius:50%; background:var(--w-accent); flex:0 0 auto;}',
    'ol{list-style:none; margin:0; padding:0}',
    'li + li{border-top:1px solid var(--w-line)}',
    '.row{width:100%; display:grid; grid-template-columns:26px minmax(0,1fr) auto 14px; align-items:center; gap:8px; padding:11px 14px; background:transparent; border:0; text-align:left; color:inherit; cursor:pointer; font:inherit; transition:background .14s ease;}',
    '.row:hover{background:var(--w-bg2)}',
    '.row:focus-visible{outline:2px solid var(--w-accent); outline-offset:-2px}',
    '.num{font-size:16px; font-weight:800; color:var(--w-faint); text-align:center; font-variant-numeric:tabular-nums; letter-spacing:-.04em;}',
    'li[data-rank="1"] .num{color:var(--w-accent)}',
    'li[data-rank="2"] .num, li[data-rank="3"] .num{color:var(--w-ink)}',
    '.main{min-width:0; display:flex; flex-wrap:wrap; align-items:center; gap:3px 6px;}',
    '.kw{font-size:14.5px; font-weight:750; letter-spacing:-.03em; color:var(--w-ink); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:100%;}',
    '.chip{font-size:10px; font-weight:650; color:var(--w-muted); border:1px solid var(--w-line); border-radius:999px; padding:1px 6px; background:var(--w-bg2); line-height:1.5; white-space:nowrap;}',
    '.chg{font-size:10.5px; font-weight:750; font-variant-numeric:tabular-nums; white-space:nowrap;}',
    '.chg.up{color:var(--w-up)} .chg.down{color:var(--w-down)} .chg.same{color:var(--w-faint); font-weight:600}',
    '.chg.new{color:var(--w-accent); background:var(--w-accent-soft); padding:0 5px; border-radius:5px; letter-spacing:.03em}',
    '.traffic{font-size:11.5px; font-weight:700; color:var(--w-ink2); font-variant-numeric:tabular-nums; white-space:nowrap;}',
    '.chev{width:14px; height:14px; color:var(--w-faint); display:grid; place-items:center; transition:transform .18s ease;}',
    '.row[aria-expanded="true"] .chev{transform:rotate(180deg); color:var(--w-ink2)}',
    '.detail{padding:0 14px 13px 48px; animation:in .18s ease;}',
    '@keyframes in{from{opacity:0; transform:translateY(-3px)} to{opacity:1; transform:none}}',
    '.summary{margin:0 0 9px; padding:10px 12px; background:var(--w-bg2); border:1px solid var(--w-line); border-radius:11px; font-size:12.5px; line-height:1.6; color:var(--w-ink2);}',
    '.links{display:flex; flex-wrap:wrap; gap:6px;}',
    '.link{display:inline-flex; align-items:center; gap:4px; padding:5px 9px; border:1px solid var(--w-line); border-radius:999px; background:var(--w-bg); font-size:11.5px; font-weight:650; color:var(--w-ink2); text-decoration:none; transition:border-color .14s ease, color .14s ease;}',
    '.link:hover{border-color:var(--w-ink); color:var(--w-ink)}',
    '.link.primary{background:var(--w-ink); color:var(--w-bg); border-color:var(--w-ink)}',
    '.foot{display:flex; align-items:center; justify-content:space-between; gap:10px; padding:10px 16px; border-top:1px solid var(--w-line); background:var(--w-bg2);}',
    '.foot a{font-size:11.5px; font-weight:700; color:var(--w-muted); text-decoration:none;}',
    '.foot a:hover{color:var(--w-accent)}',
    '.foot span{font-size:10.5px; color:var(--w-faint);}',
    '.msg{padding:18px 16px; font-size:12.5px; color:var(--w-muted); text-align:center;}',
    '.skel{padding:11px 14px; display:grid; grid-template-columns:26px 1fr; gap:10px; align-items:center;}',
    '.skel i{display:block; height:14px; border-radius:6px; background:linear-gradient(90deg, var(--w-bg2) 25%, var(--w-line) 37%, var(--w-bg2) 63%); background-size:400% 100%; animation:sh 1.4s ease infinite;}',
    '@keyframes sh{0%{background-position:100% 0}100%{background-position:-100% 0}}',
    '@media (max-width:420px){ .row{grid-template-columns:22px minmax(0,1fr) auto 12px; gap:6px; padding:10px 12px} .kw{font-size:14px} .detail{padding-left:40px} }'
  ].join('\n');

  var FLAME = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2c1 4-3 5.5-3 9a3 3 0 0 0 6 0c0-1-.4-2-1-2.7 2.4.8 4 3 4 5.7a6 6 0 1 1-12 0c0-4.5 4-6 6-12Z"/></svg>';
  var CHEV = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

  class BeefTrends extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this._openRank = null;
      this._data = null;
      this._built = false;
    }

    static get observedAttributes() { return ['limit', 'theme', 'summary']; }

    attributeChangedCallback(name) {
      if (name === 'theme') this._applyTheme();
      if (this._built && (name === 'limit' || name === 'summary')) this._render();
    }

    _applyTheme() {
      var t = (this.getAttribute('theme') || 'auto').toLowerCase();
      if (t === 'dark' || t === 'light') this.setAttribute('data-theme', t);
      else this.removeAttribute('data-theme');
    }

    _limit() {
      var n = parseInt(this.getAttribute('limit'), 10);
      if (isNaN(n)) n = 5;
      return Math.max(1, Math.min(10, n));
    }

    _showSummary() {
      return (this.getAttribute('summary') || 'true').toLowerCase() !== 'false';
    }

    connectedCallback() {
      this._applyTheme();
      if (!this._built) {
        this._built = true;
        this.shadowRoot.innerHTML = '<style>' + CSS + '</style><div class="box" part="box"><div class="skel"><i></i><i></i></div><div class="skel"><i></i><i></i></div><div class="skel"><i></i><i></i></div></div>';
        this.shadowRoot.addEventListener('click', function (ev) {
          var path = ev.composedPath ? ev.composedPath() : [];
          var btn = null;
          for (var i = 0; i < path.length; i++) {
            if (path[i] && path[i].classList && path[i].classList.contains('row')) { btn = path[i]; break; }
          }
          if (!btn) return;
          var r = parseInt(btn.getAttribute('data-rank'), 10);
          this._openRank = this._openRank === r ? null : r;
          this._syncOpen();
        }.bind(this));
        this._load();
      }
    }

    _load() {
      var self = this;
      loadData().then(function (data) {
        self._data = data;
        self._render();
      }).catch(function () {
        var box = self.shadowRoot.querySelector('.box');
        if (box) box.innerHTML = '<div class="msg">실시간 검색어를 불러오지 못했습니다.<br><a href="' + esc(SITE_URL) + '" target="_blank" rel="noopener" style="color:inherit;font-weight:700">전체 순위 보기 →</a></div>';
      });
    }

    _render() {
      if (!this._data) return;
      var data = this._data;
      var items = (data.items || []).slice(0, this._limit());
      var updated = (data.updated_at_kst || '').slice(11, 16);
      var html = '';
      items.forEach(function (item) {
        var open = this._openRank === item.rank;
        var l = item.links || {};
        html +=
          '<li data-rank="' + item.rank + '">' +
            '<button class="row" type="button" data-rank="' + item.rank + '" aria-expanded="' + (open ? 'true' : 'false') + '">' +
              '<span class="num">' + item.rank + '</span>' +
              '<span class="main">' +
                '<span class="kw">' + esc(item.keyword) + '</span>' +
                badge(item) +
                '<span class="chip">' + esc(item.category || '화제') + '</span>' +
              '</span>' +
              '<span class="traffic">' + esc(item.traffic_label || item.traffic || '') + '</span>' +
              '<span class="chev">' + CHEV + '</span>' +
            '</button>' +
            '<div class="detail" data-detail="' + item.rank + '"' + (open ? '' : ' hidden') + '>' +
              (this._showSummary() ? '<p class="summary">' + esc(item.summary) + '</p>' : '') +
              '<div class="links">' +
                '<a class="link primary" href="' + esc(safeUrl(l.google)) + '" target="_blank" rel="noopener">구글 검색</a>' +
                '<a class="link" href="' + esc(safeUrl(l.naver)) + '" target="_blank" rel="noopener">네이버</a>' +
                '<a class="link" href="' + esc(safeUrl(l.x)) + '" target="_blank" rel="noopener">X에서 보기</a>' +
              '</div>' +
            '</div>' +
          '</li>';
      }, this);

      this.shadowRoot.innerHTML = '<style>' + CSS + '</style>' +
        '<div class="box" part="box">' +
          '<div class="head">' +
            '<a class="brand" href="' + esc(SITE_URL) + '" target="_blank" rel="noopener"><span class="mark">' + FLAME + '</span><span>실시간 검색어</span></a>' +
            '<span class="updated"><span class="dot"></span>' + (updated ? esc(updated) + ' 기준' : '실시간') + '</span>' +
          '</div>' +
          '<ol>' + html + '</ol>' +
          '<div class="foot">' +
            '<a href="' + esc(SITE_URL) + '" target="_blank" rel="noopener">전체 순위 보기 →</a>' +
            '<span>Google Trends KR</span>' +
          '</div>' +
        '</div>';
    }

    _syncOpen() {
      var rows = this.shadowRoot.querySelectorAll('.row');
      var self = this;
      rows.forEach(function (btn) {
        var r = parseInt(btn.getAttribute('data-rank'), 10);
        var open = self._openRank === r;
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        var d = self.shadowRoot.querySelector('[data-detail="' + r + '"]');
        if (d) d.hidden = !open;
      });
    }
  }

  if (window.customElements && !window.customElements.get('beef-trends')) {
    window.customElements.define('beef-trends', BeefTrends);
  }
})();
