/* 직장인 계산소 — 퇴직금 계산기 (2026년 기준) */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var fmt = WL.fmt, num = WL.num;

  function calculate() {
    var entryStr = $('entryDate').value;
    var lastStr = $('lastWorkDate').value;
    var monthlyPay = num($('monthlyPay'));
    var annualBonus = num($('annualBonus'));
    var annualLeavePay = num($('annualLeavePay'));
    var invalidEl = $('severanceInvalid');

    var entry = WL.parseDate(entryStr);
    var last = WL.parseDate(lastStr);

    if (!entry || !last) {
      invalidEl.hidden = false;
      invalidEl.textContent = '입사일과 마지막 근무일을 모두 선택해 주세요.';
      return;
    }
    if (last < entry) {
      invalidEl.hidden = false;
      invalidEl.textContent = '마지막 근무일이 입사일보다 빠를 수 없습니다.';
      return;
    }
    if (monthlyPay < 100000) {
      invalidEl.hidden = false;
      invalidEl.textContent = '퇴직 전 3개월 월급을 입력해 주세요.';
      return;
    }
    invalidEl.hidden = true;

    // 계속근로일수: 입사일 ~ 마지막 근무일(포함). 퇴직일은 그 다음 날.
    var workDays = WL.daysBetween(entry, last) + 1;
    var retireDate = WL.addDays(last, 1);

    // 평균임금 산정 기간: 퇴직일 이전 3개월 (퇴직일 - 3개월 ~ 퇴직일 - 1일)
    var periodStart = WL.addMonths(retireDate, -3);
    var days3 = WL.daysBetween(periodStart, retireDate);

    // 3개월 임금총액 = 월급×3 + 연간 상여금×3/12 + 연간 연차수당×3/12
    var bonus3 = annualBonus * 3 / 12;
    var leave3 = annualLeavePay * 3 / 12;
    var total3 = monthlyPay * 3 + bonus3 + leave3;
    var dailyAvg = total3 / days3;

    var eligible = workDays >= 365;
    var severance = eligible ? dailyAvg * 30 * (workDays / 365) : 0;

    // ── 결과 표시 ──
    $('severanceResult').textContent = fmt(severance);
    $('sevRetireDate').textContent = WL.toISO(retireDate).replace(/-/g, '. ') + ' (마지막 근무일 다음 날)';
    $('sevPeriod').textContent = WL.periodText(entry, last) + ' (' + fmt(workDays) + '일)';
    $('sevWorkDays').textContent = fmt(workDays) + '일';
    $('sevDailyAvg').textContent = fmt(dailyAvg) + '원';
    $('sevTotal3').textContent = fmt(total3) + '원';
    $('sevDays3').textContent = fmt(days3) + '일';
    $('sevPeriodRange').textContent =
      WL.toISO(periodStart).replace(/-/g, '. ') + ' ~ ' + WL.toISO(WL.addDays(retireDate, -1)).replace(/-/g, '. ');
    $('sevMonthlyPay3').textContent = fmt(monthlyPay * 3) + '원';
    $('sevBonus3').textContent = fmt(bonus3) + '원';
    $('sevLeave3').textContent = fmt(leave3) + '원';

    var pills = $('sevPills');
    if (pills) {
      pills.innerHTML = '';
      var items = [];
      if (!eligible) {
        items.push({ t: '계속근로 1년 미만 — 법정 퇴직금 대상 아님', c: 'warn' });
      } else {
        items.push({ t: '재직 ' + fmt(workDays) + '일', c: '' });
        items.push({ t: '1일 평균임금 ' + fmt(dailyAvg) + '원', c: 'good' });
      }
      if (annualBonus === 0 && annualLeavePay === 0) {
        items.push({ t: '상여·연차수당 미입력', c: '' });
      }
      items.forEach(function (it) {
        var s = document.createElement('span');
        s.className = 'pill ' + it.c;
        s.textContent = it.t;
        pills.appendChild(s);
      });
    }

    var shortNote = $('sevShortNote');
    if (shortNote) shortNote.hidden = eligible;

    var bar = $('bSev');
    if (bar) {
      var ratio = Math.min(1, workDays / 1095); // 3년 기준 게이지
      bar.style.width = (ratio * 100).toFixed(1) + '%';
    }
  }

  function setDefaultDates() {
    var today = new Date();
    if ($('lastWorkDate') && !$('lastWorkDate').value) $('lastWorkDate').value = WL.toISO(today);
    if ($('entryDate') && !$('entryDate').value) {
      var threeYearsAgo = new Date(today.getFullYear() - 3, today.getMonth(), today.getDate());
      $('entryDate').value = WL.toISO(threeYearsAgo);
    }
  }

  function init() {
    var form = $('severanceForm');
    if (!form) return;

    setDefaultDates();

    form.addEventListener('input', calculate);
    form.addEventListener('change', calculate);
    form.addEventListener('submit', function (e) { e.preventDefault(); calculate(); });
    form.addEventListener('reset', function () { setTimeout(function () { setDefaultDates(); calculate(); }, 0); });
    calculate();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
