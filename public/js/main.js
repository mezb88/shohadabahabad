(function () {
  'use strict';

  document.documentElement.classList.add('js');

  /* منوی موبایل */
  var navToggle = document.querySelector('[data-nav-toggle]');
  var primaryNav = document.getElementById('primary-nav');
  function closeNav() {
    if (!primaryNav || !navToggle) return;
    primaryNav.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'باز کردن منو');
  }
  if (navToggle && primaryNav) {
    navToggle.addEventListener('click', function () {
      var open = primaryNav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      navToggle.setAttribute('aria-label', open ? 'بستن منو' : 'باز کردن منو');
    });
    primaryNav.addEventListener('click', function (event) {
      if (event.target.closest('a')) closeNav();
    });
    document.addEventListener('click', function (event) {
      if (primaryNav.classList.contains('is-open') &&
          !primaryNav.contains(event.target) && !navToggle.contains(event.target)) {
        closeNav();
      }
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && primaryNav.classList.contains('is-open')) {
        closeNav();
        navToggle.focus();
      }
    });
  }

  /* هدر چسبان + نوار پیشرفت اسکرول */
  var siteHead = document.querySelector('[data-site-head]');
  var progress = document.querySelector('[data-scroll-progress]');
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      ticking = false;
      var y = window.scrollY || 0;
      if (siteHead) siteHead.classList.toggle('is-scrolled', y > 12);
      if (progress) {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        var pct = max > 0 ? Math.min(100, Math.max(0, (y / max) * 100)) : 0;
        progress.style.width = pct + '%';
      }
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* نمایش تدریجی هنگام اسکرول */
  var revealEls = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -32px 0px' });
    revealEls.forEach(function (el) { observer.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* تأیید فرم‌های خطرناک (حذف / غیرفعال‌کردن) */
  document.addEventListener('submit', function (event) {
    var form = event.target;
    if (form && form.hasAttribute('data-confirm')) {
      if (!window.confirm(form.getAttribute('data-confirm'))) {
        event.preventDefault();
      }
    }
  });

  /* کپی لینک صفحهٔ شهید */
  document.querySelectorAll('[data-copy-link]').forEach(function (button) {
    button.addEventListener('click', function () {
      var url = window.location.href;
      var done = function () {
        var old = button.textContent;
        button.textContent = 'لینک کپی شد ✓';
        window.setTimeout(function () { button.textContent = old; }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done).catch(function () {
          window.prompt('لینک صفحه:', url);
        });
      } else {
        window.prompt('لینک صفحه:', url);
      }
    });
  });

  /* پیش‌نمایش زندهٔ تصویر انتخاب‌شده در فرم شهید */
  var imageInput = document.getElementById('image');
  var imagePreview = document.getElementById('image-preview');
  if (imageInput && imagePreview && window.FileReader) {
    imageInput.addEventListener('change', function () {
      var file = imageInput.files && imageInput.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        imagePreview.src = reader.result;
        imagePreview.hidden = false;
        imagePreview.alt = 'پیش‌نمایش تصویر انتخاب‌شده';
      };
      reader.readAsDataURL(file);
    });
  }

  /* سال فارسی در فوتر (جایگزین پیش‌فرض سمت سرور) */
  document.querySelectorAll('[data-fa-year]').forEach(function (el) {
    try {
      el.textContent = new Intl.DateTimeFormat('fa-IR', { year: 'numeric' }).format(new Date());
    } catch (e) { /* مقدار سرور باقی می‌ماند */ }
  });
})();
