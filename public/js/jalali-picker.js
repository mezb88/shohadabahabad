/* تقویم انتخاب تاریخ شمسی (جلالی) برای فیلدهای تاریخ فرم پنل مدیریت
   هستهٔ تبدیل جلالی/میلادی برگرفته از الگوریتم شناخته‌شدهٔ jalaali (MIT) */
(function () {
  'use strict';

  /* jalali-core:start */
  var BREAKS = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];

  function div(a, b) { return ~~(a / b); }
  function mod(a, b) { return a - ~~(a / b) * b; }

  function jalCal(jy, withoutLeap) {
    var bl = BREAKS.length, gy = jy + 621, leapJ = -14, jp = BREAKS[0], jm, jump, leap, leapG, march, n, i;
    if (jy < jp || jy >= BREAKS[bl - 1]) throw new Error('Invalid Jalaali year ' + jy);
    for (i = 1; i < bl; i++) {
      jm = BREAKS[i];
      jump = jm - jp;
      if (jy < jm) break;
      leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
      jp = jm;
    }
    n = jy - jp;
    leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
    if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
    leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
    march = 20 + leapJ - leapG;
    if (withoutLeap) return { gy: gy, march: march };
    if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
    leap = mod(mod(n + 1, 33) - 1, 4);
    if (leap === -1) leap = 4;
    return { leap: leap, gy: gy, march: march };
  }

  function jalCalLeap(jy) {
    var bl = BREAKS.length, jp = BREAKS[0], jm, jump, leap, n, i;
    if (jy < jp || jy >= BREAKS[bl - 1]) throw new Error('Invalid Jalaali year ' + jy);
    for (i = 1; i < bl; i++) {
      jm = BREAKS[i];
      jump = jm - jp;
      if (jy < jm) break;
      jp = jm;
    }
    n = jy - jp;
    if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
    leap = mod(mod(n + 1, 33) - 1, 4);
    if (leap === -1) leap = 4;
    return leap;
  }

  function isLeapJalaaliYear(jy) { return jalCalLeap(jy) === 0; }

  function jalaaliMonthLength(jy, jm) {
    if (jm <= 6) return 31;
    if (jm <= 11) return 30;
    return isLeapJalaaliYear(jy) ? 30 : 29;
  }

  function g2d(gy, gm, gd) {
    var d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4)
      + div(153 * mod(gm + 9, 12) + 2, 5)
      + gd - 34840408;
    d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
    return d;
  }

  function d2g(jdn) {
    var j = 4 * jdn + 139361631;
    var i, gd, gm, gy;
    j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
    i = div(mod(j, 1461), 4) * 5 + 308;
    gd = div(mod(i, 153), 5) + 1;
    gm = mod(div(i, 153), 12) + 1;
    gy = div(j, 1461) - 100100 + div(8 - gm, 6);
    return { gy: gy, gm: gm, gd: gd };
  }

  function j2d(jy, jm, jd) {
    var r = jalCal(jy, true);
    return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
  }

  function d2j(jdn) {
    var gy = d2g(jdn).gy, jy = gy - 621, r = jalCal(jy, false);
    var jdn1f = g2d(gy, 3, r.march), jd, jm, k = jdn - jdn1f;
    if (k >= 0) {
      if (k <= 185) {
        jm = 1 + div(k, 31);
        jd = mod(k, 31) + 1;
        return { jy: jy, jm: jm, jd: jd };
      }
      k -= 186;
    } else {
      jy -= 1;
      k += 179;
      if (r.leap === 1) k += 1;
    }
    jm = 7 + div(k, 30);
    jd = mod(k, 30) + 1;
    return { jy: jy, jm: jm, jd: jd };
  }

  function toJalaali(gy, gm, gd) { return d2j(g2d(gy, gm, gd)); }
  function toGregorian(jy, jm, jd) { return d2g(j2d(jy, jm, jd)); }

  function isValidJalaaliDate(jy, jm, jd) {
    return Number.isInteger(jy) && jy >= -61 && jy <= 3177 &&
      jm >= 1 && jm <= 12 && jd >= 1 && jd <= jalaaliMonthLength(jy, jm);
  }
  /* jalali-core:end */

  var MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
  var WEEKDAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
  var FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
  var YEAR_MIN = 1200, YEAR_MAX = 1450;

  function faNum(n) { return String(n).replace(/[0-9]/g, function (d) { return FA_DIGITS[Number(d)]; }); }
  function pad2(n) { return (n < 10 ? '۰' : '') + faNum(n); }
  function formatFaDate(jy, jm, jd) { return faNum(jy) + '/' + pad2(jm) + '/' + pad2(jd); }

  function toEnglishDigits(s) {
    return String(s)
      .replace(/[۰-۹]/g, function (d) { return String(FA_DIGITS.indexOf(d)); })
      .replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x660); });
  }

  function parseJalaliValue(raw) {
    var s = toEnglishDigits(raw || '').trim().replace(/[-.]/g, '/');
    if (!s) return null;
    var parts = s.split('/').map(function (p) { return p.trim(); }).filter(function (p) { return p !== ''; });
    if (!parts.length || parts.some(function (p) { return !/^[0-9]+$/.test(p); })) return null;
    var nums = parts.map(Number);
    if (nums.length === 1) {
      var jy = nums[0];
      return jy >= YEAR_MIN - 100 && jy <= YEAR_MAX + 100 ? { jy: jy, jm: 1, jd: 1, yearOnly: true } : null;
    }
    if (nums.length === 2) {
      if (!isValidJalaaliDate(nums[0], nums[1], 1)) return null;
      return { jy: nums[0], jm: nums[1], jd: 1, yearOnly: false };
    }
    if (nums.length === 3) {
      if (!isValidJalaaliDate(nums[0], nums[1], nums[2])) return null;
      return { jy: nums[0], jm: nums[1], jd: nums[2], yearOnly: false };
    }
    return null;
  }

  function todayJalali() {
    var now = new Date();
    return toJalaali(now.getFullYear(), now.getMonth() + 1, now.getDate());
  }

  function firstDayOffset(jy, jm) {
    var g = toGregorian(jy, jm, 1);
    var date = new Date(Date.UTC(g.gy, g.gm - 1, g.gd));
    var dow = date.getUTCDay(); // ۰=یکشنبه … ۶=شنبه
    return (dow + 1) % 7; // شروع هفته از شنبه
  }

  var panel = null, titleEl, gridEl, monthSel, yearSel;
  var currentInput = null, currentButton = null;
  var view = { jy: 1403, jm: 1 };
  var selected = null; // {jy, jm, jd} یا null
  var isOpen = false;

  function buildPanel() {
    if (panel) return panel;
    panel = document.createElement('div');
    panel.className = 'jalali-picker';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'تقویم انتخاب تاریخ شمسی');
    panel.hidden = true;
    panel.innerHTML =
      '<div class="jp-head">' +
        '<button type="button" class="jp-nav" data-jp-prev aria-label="ماه قبل"><span aria-hidden="true">›</span></button>' +
        '<div class="jp-title" data-jp-title></div>' +
        '<button type="button" class="jp-nav" data-jp-next aria-label="ماه بعد"><span aria-hidden="true">‹</span></button>' +
      '</div>' +
      '<div class="jp-controls">' +
        '<label>ماه <select data-jp-month aria-label="انتخاب ماه"></select></label>' +
        '<label>سال <select data-jp-year aria-label="انتخاب سال"></select></label>' +
      '</div>' +
      '<div class="jp-week" aria-hidden="true">' +
        WEEKDAYS.map(function (w) { return '<span>' + w + '</span>'; }).join('') +
      '</div>' +
      '<div class="jp-grid" data-jp-grid role="group" aria-label="روزهای ماه"></div>' +
      '<div class="jp-foot">' +
        '<button type="button" class="jp-action jp-action--today" data-jp-today>امروز</button>' +
        '<button type="button" class="jp-action" data-jp-yearonly>فقط سال</button>' +
        '<button type="button" class="jp-action" data-jp-clear>پاک کردن</button>' +
        '<button type="button" class="jp-action" data-jp-close>بستن</button>' +
      '</div>';
    document.body.appendChild(panel);
    titleEl = panel.querySelector('[data-jp-title]');
    gridEl = panel.querySelector('[data-jp-grid]');
    monthSel = panel.querySelector('[data-jp-month]');
    yearSel = panel.querySelector('[data-jp-year]');
    MONTHS.forEach(function (name, idx) {
      var opt = document.createElement('option');
      opt.value = String(idx + 1);
      opt.textContent = name;
      monthSel.appendChild(opt);
    });
    for (var y = YEAR_MIN; y <= YEAR_MAX; y++) {
      var o = document.createElement('option');
      o.value = String(y);
      o.textContent = faNum(y);
      yearSel.appendChild(o);
    }
    monthSel.addEventListener('change', function () {
      view.jm = Number(monthSel.value);
      renderPanel();
    });
    yearSel.addEventListener('change', function () {
      view.jy = Number(yearSel.value);
      renderPanel();
    });
    panel.addEventListener('click', onPanelClick);
    panel.addEventListener('keydown', onPanelKeydown);
    return panel;
  }

  function sameDate(a, b) { return a && b && a.jy === b.jy && a.jm === b.jm && a.jd === b.jd; }

  function renderPanel() {
    var jy = view.jy, jm = view.jm;
    titleEl.textContent = MONTHS[jm - 1] + ' ' + faNum(jy);
    monthSel.value = String(jm);
    yearSel.value = String(jy);
    var offset = firstDayOffset(jy, jm);
    var days = jalaaliMonthLength(jy, jm);
    var today = todayJalali();
    var html = '';
    for (var i = 0; i < offset; i++) html += '<span class="jp-empty" aria-hidden="true"></span>';
    for (var d = 1; d <= days; d++) {
      var cur = { jy: jy, jm: jm, jd: d };
      var cls = 'jp-day' + (sameDate(cur, selected) ? ' is-selected' : '') + (sameDate(cur, today) ? ' is-today' : '');
      html += '<button type="button" class="' + cls + '" data-jp-day="' + d + '" aria-label="' + MONTHS[jm - 1] + ' ' + faNum(d) + ' ' + faNum(jy) + '">' + faNum(d) + '</button>';
    }
    gridEl.innerHTML = html;
  }

  function positionPanel() {
    if (!currentInput || !panel) return;
    var rect = currentInput.getBoundingClientRect();
    var pw = panel.offsetWidth, ph = panel.offsetHeight;
    var margin = 10;
    var left = Math.round(rect.right - pw);
    left = Math.max(margin, Math.min(left, window.innerWidth - pw - margin));
    var top = Math.round(rect.bottom + 8);
    if (top + ph > window.innerHeight - margin && rect.top - ph - 8 >= margin) {
      top = Math.round(rect.top - ph - 8);
    } else if (top + ph > window.innerHeight - margin) {
      top = Math.max(margin, window.innerHeight - ph - margin);
    }
    panel.style.left = left + 'px';
    panel.style.top = top + 'px';
  }

  function setExpanded(btn, val) {
    document.querySelectorAll('[data-date-picker-btn]').forEach(function (b) {
      b.setAttribute('aria-expanded', b === btn && val ? 'true' : 'false');
    });
  }

  function openPicker(input, btn) {
    buildPanel();
    var alreadyForThis = isOpen && currentInput === input;
    currentInput = input;
    currentButton = btn;
    if (alreadyForThis) { closePicker(false); return; }
    var parsed = parseJalaliValue(input.value);
    selected = parsed && !parsed.yearOnly ? { jy: parsed.jy, jm: parsed.jm, jd: parsed.jd } : null;
    view = parsed ? { jy: parsed.jy, jm: parsed.jm } : (function () { var t = todayJalali(); return { jy: t.jy, jm: t.jm }; })();
    panel.hidden = false;
    panel.style.visibility = 'hidden';
    renderPanel();
    positionPanel();
    panel.style.visibility = '';
    isOpen = true;
    setExpanded(btn, true);
    var focusTarget = panel.querySelector('.jp-day.is-selected') || panel.querySelector('.jp-day.is-today');
    if (focusTarget) focusTarget.focus();
  }

  function closePicker(returnFocus) {
    if (!panel) return;
    panel.hidden = true;
    isOpen = false;
    setExpanded(null, false);
    if (returnFocus && currentInput) currentInput.focus();
  }

  function commitValue(text) {
    if (!currentInput) return;
    currentInput.value = text;
    currentInput.dispatchEvent(new Event('input', { bubbles: true }));
    currentInput.dispatchEvent(new Event('change', { bubbles: true }));
    closePicker(true);
  }

  function shiftMonth(delta) {
    var jy = view.jy, jm = view.jm + delta;
    if (jm > 12) { jm = 1; jy++; }
    if (jm < 1) { jm = 12; jy--; }
    jy = Math.max(YEAR_MIN, Math.min(YEAR_MAX, jy));
    view = { jy: jy, jm: jm };
    renderPanel();
  }

  function onPanelClick(event) {
    var t = event.target;
    var dayBtn = t.closest ? t.closest('[data-jp-day]') : null;
    if (dayBtn) {
      commitValue(formatFaDate(view.jy, view.jm, Number(dayBtn.getAttribute('data-jp-day'))));
      return;
    }
    if (t.closest && t.closest('[data-jp-prev]')) { shiftMonth(-1); return; }
    if (t.closest && t.closest('[data-jp-next]')) { shiftMonth(1); return; }
    if (t.closest && t.closest('[data-jp-today]')) {
      var today = todayJalali();
      commitValue(formatFaDate(today.jy, today.jm, today.jd));
      return;
    }
    if (t.closest && t.closest('[data-jp-yearonly]')) { commitValue(faNum(view.jy)); return; }
    if (t.closest && t.closest('[data-jp-clear]')) { commitValue(''); return; }
    if (t.closest && t.closest('[data-jp-close]')) { closePicker(true); return; }
  }

  function onPanelKeydown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closePicker(true);
      return;
    }
    var dayBtn = event.target.closest ? event.target.closest('[data-jp-day]') : null;
    if (!dayBtn) return;
    var d = Number(dayBtn.getAttribute('data-jp-day'));
    var delta = 0;
    if (event.key === 'ArrowLeft') delta = -1;
    else if (event.key === 'ArrowRight') delta = 1;
    else if (event.key === 'ArrowUp') delta = -7;
    else if (event.key === 'ArrowDown') delta = 7;
    else if (event.key === 'Enter' || event.key === ' ') return; // دکمه خودش کلیک می‌شود
    else return;
    event.preventDefault();
    var target = d + delta;
    var jy = view.jy, jm = view.jm;
    while (target < 1) {
      jm--; if (jm < 1) { jm = 12; jy--; }
      target += jalaaliMonthLength(jy, jm);
    }
    while (target > jalaaliMonthLength(jy, jm)) {
      target -= jalaaliMonthLength(jy, jm);
      jm++; if (jm > 12) { jm = 1; jy++; }
    }
    view = { jy: jy, jm: jm };
    renderPanel();
    var nextBtn = panel.querySelector('[data-jp-day="' + target + '"]');
    if (nextBtn) nextBtn.focus();
  }

  document.addEventListener('click', function (event) {
    var btn = event.target.closest ? event.target.closest('[data-date-picker-btn]') : null;
    if (btn) {
      var scope = btn.closest('.date-field') || document;
      var input = document.getElementById(btn.getAttribute('data-target')) || scope.querySelector('input');
      if (input) { event.preventDefault(); openPicker(input, btn); }
      return;
    }
    if (isOpen && panel && !panel.contains(event.target)) closePicker(false);
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && isOpen) closePicker(false);
  });

  window.addEventListener('resize', function () { if (isOpen) closePicker(false); });
  document.addEventListener('scroll', function (event) {
    if (!isOpen) return;
    if (panel && event.target && panel.contains(event.target)) return;
    closePicker(false);
  }, true);
})();
