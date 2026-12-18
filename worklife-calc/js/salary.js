/* 직장인 계산소 — 실수령액 계산기 (2026년 기준) */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var fmt = WL.fmt, won = WL.won, num = WL.num;

  // ── 2026년 기준 상수 ─────────────────────────────
  var RATE = {
    pension: 0.0475,   // 국민연금 근로자 4.75% (총 9.5%)
    health: 0.03595,   // 건강보험 근로자 3.595% (총 7.19%)
    ltc: 0.1314,       // 장기요양 = 건강보험료 × 13.14%
    emp: 0.009         // 고용보험(실업급여) 근로자 0.9%
  };
  var PENSION_MIN = 410000;     // 국민연금 기준소득월액 하한 (2026.7~2027.6)
  var PENSION_MAX = 6590000;    // 국민연금 기준소득월액 상한 (2026.7~2027.6)
  var HEALTH_MIN = 284344;      // 건강보험 보수월액 하한
  var HEALTH_MAX = 129527221;   // 건강보험 보수월액 상한
  var STANDARD_CREDIT = 130000; // 표준세액공제

  function laborIncomeDeduction(g) {
    var d;
    if (g <= 5000000) d = g * 0.7;
    else if (g <= 15000000) d = 3500000 + (g - 5000000) * 0.4;
    else if (g <= 45000000) d = 7500000 + (g - 15000000) * 0.15;
    else if (g <= 100000000) d = 12000000 + (g - 45000000) * 0.05;
    else d = 14750000 + (g - 100000000) * 0.02;
    return Math.min(d, 20000000);
  }

  function bracketTax(p) {
    if (p <= 0) return 0;
    if (p <= 14000000) return p * 0.06;
    if (p <= 50000000) return 840000 + (p - 14000000) * 0.15;
    if (p <= 88000000) return 6240000 + (p - 50000000) * 0.24;
    if (p <= 150000000) return 15360000 + (p - 88000000) * 0.35;
    if (p <= 300000000) return 37060000 + (p - 150000000) * 0.38;
    if (p <= 500000000) return 94060000 + (p - 300000000) * 0.40;
    if (p <= 1000000000) return 174060000 + (p - 500000000) * 0.42;
    return 384060000 + (p - 1000000000) * 0.45;
  }

  function earnedCreditLimit(g) {
    if (g <= 33000000) return 740000;
    if (g <= 70000000) return Math.max(660000, 740000 - (g - 33000000) * 0.008);
    if (g <= 120000000) return Math.max(500000, 660000 - (g - 70000000) * 0.5);
    return Math.max(200000, 500000 - (g - 120000000) * 0.5);
  }

  function childCredit(n) {
    if (n <= 0) return 0;
    if (n === 1) return 250000;
    if (n === 2) return 550000;
    return 550000 + 400000 * (n - 2);
  }

  function setBar(id, ratio) {
    var el = $(id);
    if (el) el.style.width = Math.max(0, Math.min(100, ratio * 100)).toFixed(1) + '%';
  }

  function calculate() {
    var annualMan = num($('annualSalary')); // 만원 단위
    var grossAnnual = annualMan * 10000;
    var nonTax = num($('nonTax'));
    var dependents = parseInt($('dependents').value, 10) || 1;
    var children = parseInt($('children').value, 10) || 0;
    var invalidEl = $('salaryInvalid');

    if (grossAnnual < 1000000) {
      invalidEl.hidden = false;
      invalidEl.textContent = '연봉을 100만원 이상 입력해 주세요.';
      return;
    }
    if (nonTax * 12 > grossAnnual) {
      invalidEl.hidden = false;
      invalidEl.textContent = '월 비과세액이 연봉보다 클 수 없습니다.';
      return;
    }
    if (invalidEl) invalidEl.hidden = true;

    var monthlyGross = Math.round(grossAnnual / 12);
    var monthlyTaxable = Math.max(0, monthlyGross - nonTax);
    var annualTaxable = monthlyTaxable * 12; // 총급여(과세분)

    // 1) 4대보험 (근로자 부담, 10원 미만 절사)
    var pensionBase = Math.floor(Math.min(Math.max(monthlyTaxable, PENSION_MIN), PENSION_MAX) / 1000) * 1000;
    var pension = Math.floor(pensionBase * RATE.pension / 10) * 10;
    var healthBase = Math.min(Math.max(monthlyTaxable, HEALTH_MIN), HEALTH_MAX);
    var health = Math.floor(healthBase * RATE.health / 10) * 10;
    var ltc = Math.floor(health * RATE.ltc / 10) * 10;
    var emp = Math.floor(monthlyTaxable * RATE.emp / 10) * 10;

    // 2) 근로소득세 (연간 간이 계산)
    var laborDed = laborIncomeDeduction(annualTaxable);
    var basicDed = 1500000 * dependents;
    var pensionDed = pension * 12;
    var taxBase = Math.max(0, annualTaxable - laborDed - basicDed - pensionDed - STANDARD_CREDIT);
    var calcTax = Math.floor(bracketTax(taxBase));
    var earnedCredit = calcTax <= 1300000
      ? calcTax * 0.55
      : 715000 + (calcTax - 1300000) * 0.30;
    earnedCredit = Math.min(earnedCredit, earnedCreditLimit(annualTaxable));
    var child = childCredit(children);
    var decidedTax = Math.max(0, calcTax - earnedCredit - child);
    var localTax = Math.floor(decidedTax * 0.1);

    var incomeTaxM = Math.floor(decidedTax / 12);
    var localTaxM = Math.floor(localTax / 12);

    // 3) 합계
    var insuranceTotal = pension + health + ltc + emp;
    var taxTotal = incomeTaxM + localTaxM;
    var deductionTotal = insuranceTotal + taxTotal;
    var netMonthly = monthlyGross - deductionTotal;
    var netAnnual = netMonthly * 12;
    var rate = monthlyGross > 0 ? deductionTotal / monthlyGross : 0;

    // ── 결과 표시 ──
    $('netMonthly').textContent = fmt(netMonthly);
    $('netAnnual').textContent = fmt(netAnnual) + '원';
    $('grossMonthly').textContent = fmt(monthlyGross) + '원';
    $('deductionTotal').textContent = '-' + fmt(deductionTotal) + '원';
    $('deductionRate').textContent = (rate * 100).toFixed(1) + '%';
    $('insuranceTotal').textContent = fmt(insuranceTotal) + '원';
    $('taxTotal').textContent = fmt(taxTotal) + '원';

    $('vPension').textContent = fmt(pension) + '원';
    $('vHealth').textContent = fmt(health) + '원';
    $('vLtc').textContent = fmt(ltc) + '원';
    $('vEmp').textContent = fmt(emp) + '원';
    $('vIncomeTax').textContent = fmt(incomeTaxM) + '원';
    $('vLocalTax').textContent = fmt(localTaxM) + '원';

    var maxPart = Math.max(pension, health, ltc, emp, incomeTaxM, localTaxM, 1);
    setBar('bPension', pension / maxPart);
    setBar('bHealth', health / maxPart);
    setBar('bLtc', ltc / maxPart);
    setBar('bEmp', emp / maxPart);
    setBar('bIncomeTax', incomeTaxM / maxPart);
    setBar('bLocalTax', localTaxM / maxPart);

    $('dTaxableAnnual').textContent = fmt(annualTaxable) + '원';
    $('dLaborDed').textContent = '-' + fmt(laborDed) + '원';
    $('dBasicDed').textContent = '-' + fmt(basicDed) + '원';
    $('dPensionDed').textContent = '-' + fmt(pensionDed) + '원';
    $('dStandard').textContent = '-' + fmt(STANDARD_CREDIT) + '원';
    $('dTaxBase').textContent = fmt(taxBase) + '원';
    $('dCalcTax').textContent = fmt(calcTax) + '원';
    $('dEarnedCredit').textContent = '-' + fmt(earnedCredit) + '원';
    $('dChildCredit').textContent = '-' + fmt(child) + '원';
    $('dDecided').textContent = fmt(decidedTax) + '원';
    $('dLocal').textContent = fmt(localTax) + '원';

    var pills = $('salaryPills');
    if (pills) {
      pills.innerHTML = '';
      var pillsData = [
        { text: '월 급여 ' + fmt(monthlyGross) + '원', cls: '' },
        { text: '공제율 ' + (rate * 100).toFixed(1) + '%', cls: 'good' }
      ];
      pillsData.forEach(function (p) {
        var s = document.createElement('span');
        s.className = 'pill ' + p.cls;
        s.textContent = p.text;
        pills.appendChild(s);
      });
    }

    // 연간 절세? 참고 문구
    var note = $('salaryPensionNote');
    if (note) {
      if (monthlyTaxable > PENSION_MAX) {
        note.textContent = '국민연금은 기준소득월액 상한(월 ' + fmt(PENSION_MAX) + '원)이 적용되었습니다.';
      } else if (monthlyTaxable < PENSION_MIN) {
        note.textContent = '국민연금은 기준소득월액 하한(월 ' + fmt(PENSION_MIN) + '원)이 적용되었습니다.';
      } else if (monthlyTaxable > HEALTH_MAX) {
        note.textContent = '건강보험은 보수월액 상한이 적용되었습니다.';
      } else {
        note.textContent = '4대보험 요율: 국민연금 4.75% · 건강보험 3.595% · 장기요양 13.14%(건보료 대비) · 고용보험 0.9%';
      }
    }
  }

  function init() {
    var form = $('salaryForm');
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
