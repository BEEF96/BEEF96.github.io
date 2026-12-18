/* 직장인 계산소 — common.js */
(function () {
  'use strict';

  var nf = new Intl.NumberFormat('ko-KR');

  var WL = {
    /** 천 단위 콤마 숫자 문자열 */
    fmt: function (n) {
      if (!isFinite(n)) return '0';
      return nf.format(Math.round(n));
    },
    /** "1,234원" */
    won: function (n) {
      return nf.format(Math.round(n)) + '원';
    },
    /** "123.4만원" */
    manwon: function (n) {
      var v = n / 10000;
      return (Math.round(v * 10) / 10).toLocaleString('ko-KR') + '만원';
    },
    /** 콤마가 포함된 입력값 → 숫자 */
    num: function (el) {
      if (!el) return 0;
      var raw = String(el.value == null ? '' : el.value).replace(/[^\d]/g, '');
      return raw ? parseInt(raw, 10) : 0;
    },
    /** 숫자를 입력창에 콤마 형식으로 기록 */
    setNum: function (el, v) {
      if (!el) return;
      el.value = v ? nf.format(Math.round(v)) : '';
    },
    /** data-numeric 입력창: 입력 즉시 콤마 포맷 */
    bindNumeric: function (el) {
      el.addEventListener('input', function () {
        var raw = el.value.replace(/[^\d]/g, '');
        if (raw.length > 12) raw = raw.slice(0, 12);
        var v = raw ? parseInt(raw, 10) : 0;
        el.value = raw ? nf.format(v) : '';
      });
    },
    /** 날짜(YYYY-MM-DD) → Date (로컬) */
    parseDate: function (s) {
      if (!s) return null;
      var p = s.split('-');
      if (p.length !== 3) return null;
      var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
      return isNaN(d.getTime()) ? null : d;
    },
    /** 두 날짜 사이 일수 (b - a) */
    daysBetween: function (a, b) {
      var ms = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) -
               Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
      return Math.round(ms / 86400000);
    },
    /** Date → YYYY-MM-DD */
    toISO: function (d) {
      var m = String(d.getMonth() + 1).padStart(2, '0');
      var day = String(d.getDate()).padStart(2, '0');
      return d.getFullYear() + '-' + m + '-' + day;
    },
    addMonths: function (d, n) {
      var y = d.getFullYear(), m = d.getMonth() + n, day = d.getDate();
      var last = new Date(y, m + 1, 0).getDate();
      if (day > last) day = last;
      return new Date(y, m, day);
    },
    addDays: function (d, n) {
      return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
    },
    /** 시작일~종료일(포함) 기간을 "X년 Y개월 Z일"로 */
    periodText: function (start, endInclusive) {
      var y = endInclusive.getFullYear() - start.getFullYear();
      var m = endInclusive.getMonth() - start.getMonth();
      var d = endInclusive.getDate() - start.getDate();
      if (d < 0) {
        m -= 1;
        var prevMonthDays = new Date(endInclusive.getFullYear(), endInclusive.getMonth(), 0).getDate();
        d += prevMonthDays;
      }
      if (m < 0) { y -= 1; m += 12; }
      var parts = [];
      if (y > 0) parts.push(y + '년');
      if (m > 0) parts.push(m + '개월');
      parts.push(d + '일');
      return parts.join(' ');
    },
    /** 결과 카드에 "입력값이 부족합니다" 표시 */
    showInvalid: function (id, msg) {
      var el = document.getElementById(id);
      if (!el) return;
      el.textContent = msg;
      el.hidden = false;
    }
  };

  window.WL = WL;

  function init() {
    // 1) 테마 토글
    var toggle = document.getElementById('themeToggle');
    if (toggle) {
      toggle.addEventListener('click', function () {
        var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        var next = cur === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        try { localStorage.setItem('wl-theme', next); } catch (e) {}
        toggle.setAttribute('aria-label', next === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환');
      });
    }

    // 2) 콤마 숫자 입력
    document.querySelectorAll('input[data-numeric]').forEach(function (el) {
      WL.bindNumeric(el);
      // 초기값도 콤마 포맷
      if (el.value) {
        var raw = el.value.replace(/[^\d]/g, '');
        if (raw) el.value = nf.format(parseInt(raw, 10));
      }
    });

    // 3) 프리셋 버튼: data-preset-target / data-preset-value
    document.querySelectorAll('[data-preset-target]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = document.getElementById(btn.getAttribute('data-preset-target'));
        if (!target) return;
        var val = btn.getAttribute('data-preset-value');
        target.value = val;
        target.dispatchEvent(new Event('input', { bubbles: true }));
        target.dispatchEvent(new Event('change', { bubbles: true }));
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
