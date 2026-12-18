/* 직장인 계산소 — 실업급여(구직급여) 계산기 (2026년 기준) */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var fmt = WL.fmt, num = WL.num;

  // 2026년 기준 (2026.1.1 이후 이직자)
  var MIN_HOURLY = 10320;        // 2026년 최저임금
  var LOWER_8 = 66048;           // 1일 하한액 (10,320 × 80% × 8시간)
  var UPPER_8 = 68100;           // 1일 상한액 (기초일액 상한 113,500 × 60%)
  var BASE_CAP_8 = 113500;       // 기초일액 상한

  // 소정급여일수 [50세 미만, 50세 이상·장애인]
  var DAYS = {
    t0: [120, 120],   // 1년 미만
    t1: [150, 180],   // 1년 이상 3년 미만
    t2: [180, 210],   // 3년 이상 5년 미만
    t3: [210, 240],   // 5년 이상 10년 미만
    t4: [240, 270]    // 10년 이상
  };

  function clearHighlights() {
    document.querySelectorAll('#daysTable .cell-hl').forEach(function (el) {
      el.classList.remove('cell-hl');
    });
  }

  function calculate() {
    var wage = num($('prevMonthlyWage'));
    var h = parseInt($('dailyHours').value, 10) || 8;
    var age = $('ageGroup').value;       // 'u50' | 'o50'
    var tenure = $('tenureGroup').value; // t0..t4
    var invalidEl = $('unempInvalid');

    if (wage < 100000) {
      invalidEl.hidden = false;
      invalidEl.textContent = '이직 전 월 평균임금을 입력해 주세요.';
      return;
    }
    invalidEl.hidden = true;

    var dailyAvg = wage / 30;
    var sixty = dailyAvg * 0.6;
    var lower = MIN_HOURLY * 0.8 * h;
    var upper = UPPER_8 * (h / 8);
    var capped = Math.min(Math.max(sixty, lower), upper);
    var benefit = Math.floor(capped);

    var idx = age === 'o50' ? 1 : 0;
    var days = DAYS[tenure][idx];
    var total = benefit * days;
    var monthly30 = benefit * 30;

    var applied = sixty < lower ? '하한액 적용' : (sixty > upper ? '상한액 적용' : '평균임금 60% 적용');

    $('unempDaily').textContent = fmt(benefit) + '원';
    $('unempDays').textContent = fmt(days) + '일';
    $('unempTotal').textContent = fmt(total);
    $('unempMonthly').textContent = fmt(monthly30) + '원';
    $('unempSixty').textContent = fmt(sixty) + '원';
    $('unempLower').textContent = fmt(lower) + '원';
    $('unempUpper').textContent = fmt(upper) + '원';
    $('unempApplied').textContent = applied;
    $('unempDailyAvg').textContent = fmt(dailyAvg) + '원';
    $('unempHoursOut').textContent = h + '시간';

    var pills = $('unempPills');
    if (pills) {
      pills.innerHTML = '';
      [
        { t: applied, c: sixty < lower || sixty > upper ? 'warn' : 'good' },
        { t: '소정급여일수 ' + days + '일', c: '' },
        { t: '대기 7일 후 지급', c: '' }
      ].forEach(function (it) {
        var s = document.createElement('span');
        s.className = 'pill ' + it.c;
        s.textContent = it.t;
        pills.appendChild(s);
      });
    }

    // 표에서 해당 칸 강조
    clearHighlights();
    var cell = document.getElementById('cell-' + age + '-' + tenure);
    if (cell) cell.classList.add('cell-hl');
  }

  function init() {
    var form = $('unempForm');
    if (!form) return;
    form.addEventListener('input', calculate);
    form.addEventListener('change', calculate);
    form.addEventListener('submit', function (e) { e.preventDefault(); calculate(); });
    form.addEventListener('reset', function () { setTimeout(calculate, 0); });
    calculate();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
