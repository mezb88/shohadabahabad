/* تعیین تم قبل از اولین رنگ‌آمیزی صفحه (بدون چشمک) */
(function () {
  try {
    var theme = localStorage.getItem('bahabad-theme');
    if (!theme) {
      theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  } catch (e) { /* حالت پیش‌فرض روشن */ }
})();
