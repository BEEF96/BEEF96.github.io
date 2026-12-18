/* 직장인 계산소 — 연차수당 계산기 (2026년 기준) */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var fmt = WL.fmt, num = WL.num;
  var MIN_HOURLY_2026 = 10320;

  function currentHours() {
    var h = parseInt($('weeklyHours').value, 10) || 40;
    var daily = h / 5;                       // 1일 소정근로시간
    var weeklyPaid = h + Math.min(h, 40) / 5; // 주휴 포함 주당 유급시간
    var monthly = Math.round(weeklyPaid * 4.345);
    return { weekly: h, daily: daily, monthly: monthly };
  }

  function updateRateNote() {
    var hr = currentHours();
    var note = $('hoursNote');
    if (note) {
      note.innerHTML = '월 소정근로시간 <b>' + hr.monthly + '시간</b> · 1일 소정근로시간 <b>' + hr.daily + '시간</b>';
    }
  }

  function calculate() {
    updateRateNote();
    var wage = num($('monthlyWage'));
    var accrued = num($('accruedDays'));
    var used = num($('usedDays'));
    var invalidEl = $('leaveInvalid');
    var hr = currentHours();

    if (wage < 10000) {
      invalidEl.hidden = false;
      invalidEl.textContent = '월 통상임금을 입력해 주세요.';
      return;
    }
    invalidEl.hidden = true;

    var hourly = wage / hr.monthly;
    var dailyWage = hourly * hr.daily;
    var unused = Math.max(0, accrued - used);
    var allowance = dailyWage * unused;

    $('leaveAllowance').textContent = fmt(allowance);
    $('leaveDaily').textContent = fmt(dailyWage) + '원';
    if ($('leaveDaily2')) $('leaveDaily2').textContent = fmt(dailyWage) + '원';
    $('leaveHourly').textContent = Math.round(hourly).toLocaleString('ko-KR') + '원';
    $('leaveUnused').textContent = fmt(unused) + '일';
    if ($('leaveUnused2')) $('leaveUnused2').textContent = fmt(unused) + '일';
    $('leaveAccruedOut').textContent = fmt(accrued) + '일';
    $('leaveUsedOut').textContent = fmt(used) + '일';
    $('leaveMonthlyHours').textContent = fmt(hr.monthly) + '시간';
    $('leaveDailyHours').textContent = hr.daily + '시간';

    var pct = accrued > 0 ? unused / accrued : 0;
    var bar = $('bLeave');
    if (bar) bar.style.width = Math.max(0, Math.min(100, pct * 100)).toFixed(1) + '%';

    var pills = $('leavePills');
    if (pills) {
      pills.innerHTML = '';
      var items = [
        { t: '미사용 ' + fmt(unused) + '일', c: '' },
        { t: '1일 통상임금 ' + fmt(dailyWage) + '원', c: 'good' }
      ];
      if (used > accrued) items.push({ t: '사용 일수가 발생 일수보다 많아요', c: 'warn' });
      if (hourly < MIN_HOURLY_2026 && hr.weekly >= 15) {
        items.push({ t: '2026년 최저임금 시급(10,320원) 미만', c: 'warn' });
      }
      items.forEach(function (it) {
        var s = document.createElement('span');
        s.className = 'pill ' + it.c;
        s.textContent = it.t;
        pills.appendChild(s);
      });
    }

    var warn = $('leaveOverNote');
    if (warn) warn.hidden = !(used > accrued);
  }

  function init() {
    var form = $('leaveForm');
    if (!form) return;

    var tenure = $('tenure');
    if (tenure) {
      tenure.addEventListener('change', function () {
        if ($('accruedDays')) {
          $('accruedDays').value = tenure.value;
          calculate();
        }
      });
    }
    form.addEventListener('input', calculate);
    form.addEventListener('change', calculate);
    form.addEventListener('submit', function (e) { e.preventDefault(); calculate(); });
    form.addEventListener('reset', function () { setTimeout(calculate, 0); });
    calculate();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
