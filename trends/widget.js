/*!
 * 실시간 검색어 위젯 — BEEF TRENDS
 * 사용법:
 *   <beef-trends limit="5" theme="auto"></beef-trends>
 *   <script src="https://beef96.github.io/trends/widget.js" async></script>
 * 옵션: limit(1~10, 기본 5), theme(auto|light|dark), summary(true|false)
 * 기본(auto·light)은 화이트+블랙 인포그래픽 테마, dark는 다크 테마.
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

  function trafficNum(item) {
    if (!item) return 0;
    var raw = String(item.traffic || item.traffic_label || '').replace(/[^0-9.]/g, '');
    var v = parseFloat(raw);
    return isNaN(v) ? 0 : v;
  }

  // 검색량 구간 차이가 보이도록 제곱근 스케일로 막대 폭 계산
  function volumePct(item, max) {
    var v = trafficNum(item);
    if (!v || !max) return 0;
    return Math.max(8, Math.min(100, Math.round(Math.sqrt(v / max) * 100)));
  }

  function badge(item) {
    if (!item.change) return '';
    if (item.change === 'new') return '<span class="chg new">NEW</span>';
    if (item.change === 'up') return '<span class="chg up">▲' + Math.abs(item.delta) + '</span>';
    if (item.change === 'down') return '<span class="chg down">▼' + Math.abs(item.delta) + '</span>';
    return '';
  }

  var CSS = [
    ':host{',
    '  --w-bg:#ffffff; --w-bg2:#f7f8fa; --w-ink:#0d0e12; --w-ink2:#2b2f38; --w-muted:#5f6573;',
    '  --w-faint:#8d93a1; --w-line:rgba(15,23,42,.10); --w-line-soft:rgba(15,23,42,.06);',
    '  --w-accent:#10b981; --w-accent-ink:#0a8a61; --w-accent-soft:rgba(16,185,129,.12);',
    '  --w-up:#0a8a61; --w-down:#c93c3c; --w-track:#e9ecf0;',
    '  --w-mark-bg:#0d0e12; --w-mark-fg:#ffffff;',
    '  --w-shadow:0 1px 2px rgba(15,23,42,.05), 0 12px 28px -22px rgba(15,23,42,.22);',
    '  display:block; width:100%; color:var(--w-ink);',
    '  font-family:"Pretendard Variable",Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;',
    '  font-size:14px; line-height:1.55; letter-spacing:-.01em; word-break:keep-all;',
    '  -webkit-font-smoothing:antialiased; text-align:left;',
    '}',
    ':host([data-theme="dark"]){',
    '  --w-bg:#0c0d10; --w-bg2:#111216; --w-ink:#f2f2f3; --w-ink2:#b6b8bf; --w-muted:#85878f;',
    '  --w-faint:#5c5e66; --w-line:rgba(255,255,255,.09); --w-line-soft:rgba(255,255,255,.05);',
    '  --w-accent:#3ddc97; --w-accent-ink:#3ddc97; --w-accent-soft:rgba(61,220,151,.12);',
    '  --w-up:#3ddc97; --w-down:#f07474; --w-track:rgba(255,255,255,.09);',
    '  --w-mark-bg:#f2f2f3; --w-mark-fg:#0c0d10;',
    '  --w-shadow:inset 0 1px 0 rgba(255,255,255,.04), 0 1px 2px rgba(0,0,0,.3);',
    '}',
    '*{box-sizing:border-box}',
    '.box{background:var(--w-bg); border:1px solid var(--w-line); border-radius:14px; overflow:hidden; box-shadow:var(--w-shadow);}',
    '.head{display:flex; align-items:center; justify-content:space-between; gap:10px; padding:12px 14px 11px; border-bottom:1px solid var(--w-line-soft);}',
    '.brand{display:inline-flex; align-items:center; gap:8px; font-weight:700; font-size:13.5px; letter-spacing:-.02em; color:var(--w-ink); text-decoration:none;}',
    '.mark{width:22px; height:22px; border-radius:6px; background:var(--w-mark-bg); color:var(--w-mark-fg); display:grid; place-items:center; flex:0 0 auto;}',
    '.mark svg{width:13px; height:13px; display:block}',
    '.mark .mk-dot{fill:var(--w-accent)}',
    '.updated{display:inline-flex; align-items:center; gap:6px; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:10px; letter-spacing:.03em; font-weight:500; color:var(--w-muted); font-variant-numeric:tabular-nums; white-space:nowrap;}',
    '.dot{width:5px; height:5px; border-radius:50%; background:var(--w-accent); flex:0 0 auto;}',
    'ol{list-style:none; margin:0; padding:0}',
    'li + li{border-top:1px solid var(--w-line-soft)}',
    '.row{width:100%; display:grid; grid-template-columns:24px minmax(0,1fr) auto 13px; align-items:center; gap:9px; padding:10px 14px; background:transparent; border:0; text-align:left; color:inherit; cursor:pointer; font:inherit; transition:background .14s ease;}',
    '.row:hover{background:var(--w-bg2)}',
    '.row:focus-visible{outline:2px solid var(--w-accent); outline-offset:-2px}',
    '.num{font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:11px; font-weight:500; color:var(--w-faint); text-align:left; font-variant-numeric:tabular-nums; letter-spacing:.02em;}',
    'li[data-rank="1"] .num{display:inline-grid; place-items:center; width:20px; height:18px; border-radius:5px; background:var(--w-ink); color:var(--w-bg); font-size:9.5px; font-weight:600;}',
    'li[data-rank="2"] .num, li[data-rank="3"] .num{color:var(--w-ink2)}',
    '.main{min-width:0; display:flex; flex-direction:column; gap:5px;}',
    '.line{display:flex; flex-wrap:wrap; align-items:center; gap:3px 7px; min-width:0;}',
    '.kw{font-size:14px; font-weight:650; letter-spacing:-.025em; color:var(--w-ink); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:100%;}',
    '.chip{font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:9px; font-weight:500; letter-spacing:.08em; color:var(--w-faint); border-left:1px solid var(--w-line); padding-left:6px; line-height:1.4; white-space:nowrap;}',
    '.meter{display:block; width:100%; max-width:220px; height:3px; border-radius:999px; background:var(--w-track); overflow:hidden;}',
    '.meter-fill{display:block; height:100%; border-radius:999px; background:var(--w-ink);}',
    '.chg{font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:9.5px; font-weight:500; font-variant-numeric:tabular-nums; white-space:nowrap; letter-spacing:.02em;}',
    '.chg.up{color:var(--w-up)} .chg.down{color:var(--w-down)} .chg.same{color:var(--w-faint)}',
    '.chg.new{color:var(--w-bg); background:var(--w-ink); padding:0 4px; border-radius:4px; letter-spacing:.08em}',
    '.traffic{font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:10.5px; font-weight:600; color:var(--w-ink); font-variant-numeric:tabular-nums; white-space:nowrap; align-self:start; padding-top:2px;}',
    '.chev{width:13px; height:13px; color:var(--w-faint); display:grid; place-items:center; transition:transform .18s ease;}',
    '.row[aria-expanded="true"] .chev{transform:rotate(180deg); color:var(--w-ink)}',
    '.detail{padding:0 14px 12px 47px; animation:in .16s ease;}',
    '@keyframes in{from{opacity:0; transform:translateY(-3px)} to{opacity:1; transform:none}}',
    '.summary{margin:0 0 9px; padding:2px 0 2px 11px; border-left:2px solid var(--w-ink); font-size:12px; line-height:1.7; color:var(--w-ink2);}',
    '.links{display:flex; flex-wrap:wrap; gap:5px;}',
    '.link{display:inline-flex; align-items:center; gap:4px; padding:5px 9px; border:1px solid var(--w-line); border-radius:6px; background:transparent; font-size:11px; font-weight:500; color:var(--w-ink2); text-decoration:none; transition:border-color .14s ease, color .14s ease, background .14s ease;}',
    '.link:hover{border-color:var(--w-ink2); color:var(--w-ink)}',
    '.link.primary{background:var(--w-ink); color:var(--w-bg); border-color:var(--w-ink)}',
    '.foot{display:flex; align-items:center; justify-content:space-between; gap:10px; padding:9px 14px; border-top:1px solid var(--w-line-soft);}',
    '.foot a{font-size:11px; font-weight:600; color:var(--w-muted); text-decoration:none;}',
    '.foot a:hover{color:var(--w-accent-ink)}',
    '.foot span{font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:9px; letter-spacing:.06em; color:var(--w-faint);}',
    '.msg{padding:18px 16px; font-size:12px; color:var(--w-muted); text-align:center;}',
    '.skel{padding:10px 14px; display:grid; grid-template-columns:24px 1fr; gap:10px; align-items:center;}',
    '.skel i{display:block; height:12px; border-radius:4px; background:linear-gradient(90deg, var(--w-line-soft) 25%, var(--w-line) 37%, var(--w-line-soft) 63%); background-size:400% 100%; animation:sh 1.6s ease infinite;}',
    '@keyframes sh{0%{background-position:100% 0}100%{background-position:-100% 0}}',
    '@media (max-width:420px){ .row{grid-template-columns:20px minmax(0,1fr) auto 12px; gap:6px; padding:9px 12px} .kw{font-size:13.5px} .detail{padding-left:40px} }'
  ].join('\n');

  var MARK = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="14" width="3" height="7" rx="1" fill="currentColor"/><rect x="8.5" y="9" width="3" height="12" rx="1" fill="currentColor" opacity=".72"/><rect x="14" y="4" width="3" height="17" rx="1" fill="currentColor" opacity=".46"/><circle class="mk-dot" cx="20" cy="5.5" r="2"/></svg>';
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
      var maxTraffic = items.reduce(function (m, i) { return Math.max(m, trafficNum(i)); }, 0);
      var html = '';
      items.forEach(function (item) {
        var open = this._openRank === item.rank;
        var l = item.links || {};
        var pct = volumePct(item, maxTraffic);
        html +=
          '<li data-rank="' + item.rank + '">' +
            '<button class="row" type="button" data-rank="' + item.rank + '" aria-expanded="' + (open ? 'true' : 'false') + '">' +
              '<span class="num">' + item.rank + '</span>' +
              '<span class="main">' +
                '<span class="line">' +
                  '<span class="kw">' + esc(item.keyword) + '</span>' +
                  badge(item) +
                  '<span class="chip">' + esc(item.category || '화제') + '</span>' +
                '</span>' +
                '<span class="meter" aria-hidden="true"><span class="meter-fill" style="width:' + pct + '%"></span></span>' +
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
            '<a class="brand" href="' + esc(SITE_URL) + '" target="_blank" rel="noopener"><span class="mark">' + MARK + '</span><span>실시간 검색어</span></a>' +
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
