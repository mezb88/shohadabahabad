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

  /* نمایش تدریجی هنگام اسکرول (قابل استفاده مجدد بعد از ناوبری نرم) */
  var revealObserver = null;
  function observeReveals(scope) {
    var els = (scope || document).querySelectorAll('.rv:not(.in)');
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!('IntersectionObserver' in window) || reduceMotion) {
      els.forEach(function (el) { el.classList.add('in'); });
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -32px 0px' });
    }
    els.forEach(function (el) { revealObserver.observe(el); });
  }
  observeReveals(document);

  /* تأیید فرم‌های خطرناک (حذف / غیرفعال‌کردن) */
  document.addEventListener('submit', function (event) {
    var form = event.target;
    if (form && form.hasAttribute('data-confirm')) {
      if (!window.confirm(form.getAttribute('data-confirm'))) {
        event.preventDefault();
      }
    }
  });

  /* کپی لینک صفحهٔ شهید (واگذاری رویداد برای محتوای تعویض‌شده در ناوبری نرم) */
  document.addEventListener('click', function (event) {
    var button = event.target.closest ? event.target.closest('[data-copy-link]') : null;
    if (!button) return;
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

  /* ---------- دارک‌مود ---------- */
  function syncThemeToggles() {
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    });
  }
  document.addEventListener('click', function (event) {
    var btn = event.target.closest ? event.target.closest('[data-theme-toggle]') : null;
    if (!btn) return;
    var dark = document.documentElement.getAttribute('data-theme') !== 'dark';
    if (dark) {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    try { localStorage.setItem('bahabad-theme', dark ? 'dark' : 'light'); } catch (e) { /* ignore */ }
    syncThemeToggles();
  });
  syncThemeToggles();

  /* ---------- ناوبری نرم (PJAX) صفحات عمومی ---------- */
  var pageCache = new Map();
  var navAbort = null;
  var navSeq = 0;
  var announcer = document.getElementById('page-announcer');
  var pjaxSupported = 'pushState' in window.history && 'fetch' in window && 'DOMParser' in window;

  function scrollInstant(y) {
    var root = document.documentElement;
    var prev = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, y);
    root.style.scrollBehavior = prev;
  }

  function syncNavActive(pathname) {
    document.querySelectorAll('[data-nav-path]').forEach(function (el) {
      var path = el.getAttribute('data-nav-path');
      var active = path === '/'
        ? pathname === '/'
        : path === '/martyrs'
          ? pathname.startsWith('/martyrs') && !pathname.endsWith('/image')
          : pathname === path;
      el.classList.toggle('is-active', active);
      if (active) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
    });
  }

  function applyPage(html, url) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    var newMain = doc.getElementById('main');
    var currentMain = document.getElementById('main');
    if (!newMain || !currentMain) throw new Error('no-main');
    document.title = doc.title;
    var metaDesc = doc.querySelector('meta[name="description"]');
    var curDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && curDesc) curDesc.setAttribute('content', metaDesc.getAttribute('content') || '');
    var canon = doc.querySelector('link[rel="canonical"]');
    var curCanon = document.querySelector('link[rel="canonical"]');
    if (canon && curCanon) {
      curCanon.setAttribute('href', canon.getAttribute('href') || '');
    } else if (canon) {
      var link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      link.setAttribute('href', canon.getAttribute('href') || '');
      document.head.appendChild(link);
    } else if (curCanon) {
      curCanon.remove();
    }
    currentMain.innerHTML = newMain.innerHTML;
    currentMain.classList.remove('page-enter');
    void currentMain.offsetWidth;
    currentMain.classList.add('page-enter');
    syncNavActive(new URL(url).pathname);
    if (announcer) announcer.textContent = doc.title;
    observeReveals(currentMain);
  }

  function navigate(targetUrl, options) {
    options = options || {};
    var target = new URL(targetUrl, window.location.origin).href;
    var dest = new URL(target);
    var here = new URL(window.location.href);
    if (!options.popstate && dest.pathname === here.pathname && dest.search === here.search) {
      scrollInstant(0);
      closeNav();
      return Promise.resolve();
    }
    var mySeq = ++navSeq;
    if (navAbort) navAbort.abort();
    navAbort = 'AbortController' in window ? new AbortController() : null;
    document.body.classList.add('is-navigating');
    var cached = pageCache.get(target);
    var request;
    if (options.popstate && cached) {
      request = Promise.resolve(cached);
    } else {
      request = fetch(target, {
        headers: { 'X-Requested-With': 'PJAX' },
        credentials: 'same-origin',
        signal: navAbort ? navAbort.signal : undefined,
      }).then(function (res) {
        if (!res.ok && res.status !== 404) throw new Error('http-' + res.status);
        return res.text();
      }).then(function (html) {
        pageCache.set(target, html);
        return html;
      }).catch(function (err) {
        if (cached) return cached;
        throw err;
      });
    }
    return request.then(function (html) {
      if (mySeq !== navSeq) return;
      try { history.replaceState({ scrollY: window.scrollY }, '', window.location.href); } catch (e) { /* ignore */ }
      applyPage(html, target);
      scrollInstant(options.restoreScroll || 0);
      if (!options.popstate) {
        try { history.pushState({ scrollY: 0 }, '', target); }
        catch (e) { window.location.href = target; return; }
      }
      closeNav();
    }).catch(function (err) {
      if (mySeq !== navSeq || (err && err.name === 'AbortError')) return;
      window.location.href = target;
    }).finally(function () {
      if (mySeq === navSeq) document.body.classList.remove('is-navigating');
    });
  }

  function isPjaxEligibleLink(anchor) {
    if (!anchor || !anchor.getAttribute('href')) return false;
    if (anchor.target && anchor.target !== '' && anchor.target !== '_self') return false;
    if (anchor.hasAttribute('download')) return false;
    var url;
    try { url = new URL(anchor.href); } catch (e) { return false; }
    if (url.origin !== window.location.origin) return false;
    if (url.pathname.startsWith('/admin')) return false;
    if (url.pathname.endsWith('/image')) return false;
    if (url.pathname === '/sw.js' || url.pathname === '/manifest.webmanifest') return false;
    if (url.hash && url.pathname === window.location.pathname && url.search === window.location.search) return false;
    return true;
  }

  if (pjaxSupported) {
    try { history.replaceState({ scrollY: 0 }, '', window.location.href); } catch (e) { /* ignore */ }

    document.addEventListener('click', function (event) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      var anchor = event.target.closest ? event.target.closest('a[href]') : null;
      if (!anchor || !isPjaxEligibleLink(anchor)) return;
      event.preventDefault();
      navigate(anchor.getAttribute('href'));
    });

    document.addEventListener('submit', function (event) {
      var form = event.target;
      if (!form || !form.classList || !(form.classList.contains('hero-search') || form.classList.contains('filters'))) return;
      event.preventDefault();
      var params = new URLSearchParams(new FormData(form));
      var clean = new URLSearchParams();
      params.forEach(function (value, key) { if (value !== '') clean.set(key, value); });
      var action = form.getAttribute('action') || '/martyrs';
      var qs = clean.toString();
      navigate(action + (qs ? '?' + qs : ''));
    });

    window.addEventListener('popstate', function (event) {
      var y = event.state && typeof event.state.scrollY === 'number' ? event.state.scrollY : 0;
      navigate(window.location.href, { popstate: true, restoreScroll: y });
    });
  }

  /* ---------- PWA: سرویس‌ورکر و نصب اپ ---------- */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js').catch(function () { /* محیط غیر HTTPS */ });
    });
  }
  var deferredInstall = null;
  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    deferredInstall = event;
    var btn = document.getElementById('pwa-install');
    if (btn) btn.hidden = false;
  });
  document.addEventListener('click', function (event) {
    var btn = event.target.closest ? event.target.closest('#pwa-install') : null;
    if (!btn || !deferredInstall) return;
    deferredInstall.prompt();
    if (deferredInstall.userChoice) {
      deferredInstall.userChoice.then(function () {
        deferredInstall = null;
        btn.hidden = true;
      }).catch(function () { /* ignore */ });
    }
  });
  window.addEventListener('appinstalled', function () {
    var btn = document.getElementById('pwa-install');
    if (btn) btn.hidden = true;
  });

})();
