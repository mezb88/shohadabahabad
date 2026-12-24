(function () {
  'use strict';

  // Mobile navigation
  document.querySelectorAll('[data-nav-toggle]').forEach(function (button) {
    button.addEventListener('click', function () {
      var nav = document.getElementById(button.getAttribute('aria-controls') || 'primary-nav');
      if (!nav) return;
      var open = nav.classList.toggle('is-open');
      button.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });

  // Confirm dangerous forms (delete / deactivate)
  document.addEventListener('submit', function (event) {
    var form = event.target;
    if (form && form.hasAttribute('data-confirm')) {
      var message = form.getAttribute('data-confirm');
      if (!window.confirm(message)) {
        event.preventDefault();
      }
    }
  });

  // Copy page link on martyr pages
  document.querySelectorAll('[data-copy-link]').forEach(function (button) {
    button.addEventListener('click', function () {
      var url = window.location.href;
      var done = function () {
        var old = button.textContent;
        button.textContent = 'لینک کپی شد ✓';
        setTimeout(function () { button.textContent = old; }, 1800);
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

  // Persian year in footer (progressive enhancement)
  document.querySelectorAll('[data-fa-year]').forEach(function (el) {
    try {
      el.textContent = new Intl.DateTimeFormat('fa-IR', { year: 'numeric' }).format(new Date());
    } catch (e) { /* server-rendered value stays */ }
  });
})();
