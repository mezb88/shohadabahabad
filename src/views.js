const { escapeHtml: esc } = require('./security');

function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Tehran',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 16).replace('T', ' ');
  }
}

function currentPersianYear() {
  try {
    return new Intl.DateTimeFormat('fa-IR', { year: 'numeric' }).format(new Date());
  } catch {
    return String(new Date().getFullYear());
  }
}

function paragraphs(text) {
  if (!text || !String(text).trim()) return '';
  return String(text)
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`)
    .join('\n');
}

function initials(fullName) {
  const words = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'ش';
  if (words.length === 1) return words[0].slice(0, 1);
  return `${words[0].slice(0, 1)}${words[words.length - 1].slice(0, 1)}`;
}

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
function faIndex(n) {
  return String(n + 1).padStart(2, '0').replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}
function faNum(n) {
  try { return new Intl.NumberFormat('fa-IR').format(n); } catch { return String(n); }
}

function siteNameOf(settings) {
  return ((settings && settings.siteTitle) || '').trim() || 'شهدای شهرستان بهاباد';
}

/* لالهٔ یادمان — طاقچهٔ سنگی با گل لاله */
const tulipSvg = `<svg class="brand-mark" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
  <path d="M10 58V32C10 18 12 8 32 4c20 4 22 14 22 28v26" fill="none" stroke="#c9a45c" stroke-width="3"/>
  <path d="M32 14c3.2 4.8 5.1 8.8 5.1 13.4 0 4.7-2.1 8.2-5.1 10.1-3-1.9-5.1-5.4-5.1-10.1C26.9 22.8 28.8 18.8 32 14Z" fill="#c9a45c"/>
  <path d="M19 19c4.2 2.6 7.3 5.5 9 9.3 1.6 4 .9 7.6-.9 10.7-4.1-1.3-7-4.4-8.2-8.2-1-3.6-.6-7.9.1-11.8Z" fill="#a31621"/>
  <path d="M45 19c-4.2 2.6-7.3 5.5-9 9.3-1.6 4-.9 7.6.9 10.7 4.1-1.3 7-4.4 8.2-8.2 1-3.6.6-7.9-.1-11.8Z" fill="#a31621"/>
  <path d="M32 39v13" stroke="#d4af37" stroke-width="3" stroke-linecap="round"/>
  <path d="M32 47c-3.6-.9-6.3-3-7.8-6.2 3.7.4 6.5 2.4 7.8 6.2Z" fill="#d4af37"/>
</svg>`;


const moonSvg = `<svg class="nav-ico ico-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
const sunSvg = `<svg class="nav-ico ico-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`;
const homeNavSvg = `<svg class="nav-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/></svg>`;
const tulipNavSvg = `<svg class="nav-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3c1.9 2.8 3 5.2 3 7.8 0 0-1.2 2.2-3 2.2s-3-2.2-3-2.2C9 8.2 10.1 5.8 12 3Z"/><path d="M12 13v8"/><path d="M12 17c-2.2-.5-3.9-2-4.8-4.2 2 .3 3.7 1.7 4.8 4.2Z"/><path d="M12 15.5c2.2-.5 3.9-2 4.8-4.2-2 .3-3.7 1.7-4.8 4.2Z"/></svg>`;
const bookNavSvg = `<svg class="nav-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`;
const downloadSvg = `<svg class="nav-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>`;

function themeToggleButton(extraClass = '') {
  return `<button type="button" class="theme-toggle ${esc(extraClass)}" data-theme-toggle aria-pressed="false" aria-label="تغییر حالت روشن و تیره" title="حالت تیره / روشن">${moonSvg}${sunSvg}</button>`;
}

const sideIcoAttrs = 'class="side-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"';
const icoGrid = `<svg ${sideIcoAttrs}><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>`;
const icoBook = `<svg ${sideIcoAttrs}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`;
const icoPlus = `<svg ${sideIcoAttrs}><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>`;
const icoUsers = `<svg ${sideIcoAttrs}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`;
const icoUser = `<svg ${sideIcoAttrs}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
const icoActivity = `<svg ${sideIcoAttrs}><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>`;
const icoExternal = `<svg ${sideIcoAttrs}><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6"/><path d="M10 14L21 3"/></svg>`;
const icoSliders = `<svg ${sideIcoAttrs}><path d="M4 6h9M19 6h1M4 12h3M13 12h7M4 18h11M21 18h-1"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>`;

function martyrAvatar(martyr, className = '') {
  const isHero = String(className).includes('hero');
  const sizeAttrs = isHero ? ' width="208" height="272"' : ' width="126" height="162"';
  const loadAttrs = isHero ? ' loading="eager" fetchpriority="high"' : ' loading="lazy"';
  if (martyr.hasImage && martyr.slug) {
    return `<img class="avatar avatar--photo ${esc(className)}" src="/martyrs/${esc(encodeURIComponent(martyr.slug))}/image" alt="تصویر شهید ${esc(martyr.fullName)}"${sizeAttrs}${loadAttrs} referrerpolicy="no-referrer">`;
  }
  if (martyr.imageUrl && /^https?:\/\//i.test(martyr.imageUrl)) {
    return `<img class="avatar avatar--photo ${esc(className)}" src="${esc(martyr.imageUrl)}" alt="تصویر شهید ${esc(martyr.fullName)}"${sizeAttrs}${loadAttrs} referrerpolicy="no-referrer">`;
  }
  return `<div class="avatar ${esc(className)}" aria-hidden="true"><span>${esc(initials(martyr.fullName))}</span><small>شهید</small></div>`;
}

const ASSET_V = '10';

function publicLayout({ title, description, body, currentPath = '/', ogImage = '', ogType = 'website', canonicalPath = '', robotsMeta = 'index,follow', jsonLd = null, siteUrl = '', settings = {} }) {
  const siteTitle = siteNameOf(settings);
  const fullTitle = title ? `${title} | ${siteTitle}` : `${siteTitle} — آرشیو زندگینامه و وصیت‌نامه شهدا`;
  const desc = description || String(settings.siteDescription || '').trim();
  const taglineHtml = String(settings.siteTagline || '').trim() ? `<small>${esc(settings.siteTagline)}</small>` : '';
  const footerTextHtml = String(settings.footerText || '').trim() ? `<p>${esc(settings.footerText).replace(/\n/g, '<br>')}</p>` : '';
  const footerQuoteHtml = String(settings.footerQuote || '').trim()
    ? `<div class="foot-quote"><strong>یادمان</strong><blockquote>«${esc(settings.footerQuote).replace(/\n/g, '<br>')}»</blockquote>${String(settings.footerQuoteAuthor || '').trim() ? `<span>${esc(settings.footerQuoteAuthor)}</span>` : ''}</div>`
    : '';
  return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(fullTitle)}</title>
  ${desc ? `<meta name="description" content="${esc(desc)}">` : ''}
  <meta name="robots" content="${esc(robotsMeta)}">
  ${canonicalPath ? `<link rel="canonical" href="${esc(siteUrl ? `${siteUrl}${canonicalPath}` : canonicalPath)}">` : ''}
  <meta name="theme-color" content="#141210">
  <meta property="og:type" content="${esc(ogType)}">
  <meta property="og:locale" content="fa_IR">
  <meta property="og:title" content="${esc(fullTitle)}">
  ${desc ? `<meta property="og:description" content="${esc(desc)}">` : ''}
  ${ogImage ? `<meta property="og:image" content="${esc(ogImage)}">` : ''}
  <meta name="twitter:card" content="${ogImage ? 'summary_large_image' : 'summary'}">
  <meta name="twitter:title" content="${esc(fullTitle)}">
  ${desc ? `<meta name="twitter:description" content="${esc(desc)}">` : ''}
  ${ogImage ? `<meta name="twitter:image" content="${esc(ogImage)}">` : ''}
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  ${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\u003c')}</script>` : ''}
  <script src="/js/theme-init.js"></script>
  <link rel="manifest" href="/manifest.webmanifest">
  <link rel="apple-touch-icon" href="/icons/icon-192.png">
  <link rel="stylesheet" href="/css/style.css?v=${ASSET_V}">
</head>
<body class="has-bottom-nav">
  <a class="skip-link" href="#main">پرش به محتوای اصلی</a>
  <div class="scroll-progress" data-scroll-progress aria-hidden="true"></div>
  <div class="nav-progress" aria-hidden="true"></div>
  <p class="sr-only" id="page-announcer" role="status" aria-live="polite"></p>
  <header class="site-head" data-site-head>
    <div class="wrap head-wrap">
      <a class="brand" href="/">
        ${tulipSvg}
        <span class="brand-text">
          <strong>${esc(siteTitle)}</strong>
          ${taglineHtml}
        </span>
      </a>
      ${themeToggleButton('theme-toggle--head')}
      <button class="nav-btn" type="button" data-nav-toggle aria-expanded="false" aria-controls="primary-nav" aria-label="باز کردن منو">
        <span></span><span></span><span></span>
      </button>
      <nav id="primary-nav" class="main-nav" aria-label="ناوبری اصلی">
        <a href="/" data-nav-path="/" class="${currentPath === '/' ? 'is-active' : ''}">خانه</a>
        <a href="/martyrs" data-nav-path="/martyrs" class="${currentPath.startsWith('/martyrs') ? 'is-active' : ''}">شهدا</a>
        <a href="/about" data-nav-path="/about" class="${currentPath === '/about' ? 'is-active' : ''}">دربارهٔ بهاباد</a>
        <span class="nav-sep" aria-hidden="true"></span>
        <a class="nav-admin" href="/admin/login">ورود مدیر</a>
      </nav>
    </div>
  </header>
  <main id="main">
    ${body}
  </main>
  <footer class="site-foot">
    <div class="foot-mega" aria-hidden="true">${esc(siteTitle)}</div>
    <div class="wrap foot-grid">
      <div class="foot-brand">
        <div class="brand brand--foot">${tulipSvg}<span class="brand-text"><strong>${esc(siteTitle)}</strong>${taglineHtml}</span></div>
        ${footerTextHtml}
      </div>
      <nav class="foot-links" aria-label="پیوندهای پایین صفحه">
        <strong>دسترسی سریع</strong>
        <a href="/">خانه</a>
        <a href="/martyrs">فهرست شهدا</a>
        <a href="/about">دربارهٔ بهاباد</a>
        <a href="/admin/login">پنل مدیریت</a>
      </nav>
      ${footerQuoteHtml}
    </div>
    <div class="wrap foot-bar">
      <span>© <span data-fa-year>${esc(currentPersianYear())}</span> ـ آرشیو شهدای شهرستان بهاباد یزد</span>
      <span>ساخته‌شده با احترام به یاد شهدا</span>
    </div>
  </footer>
  <nav class="bottom-nav" aria-label="منوی ناوبری موبایل">
    <a href="/" data-nav-path="/" class="bottom-item ${currentPath === '/' ? 'is-active' : ''}">${homeNavSvg}<span>خانه</span></a>
    <a href="/martyrs" data-nav-path="/martyrs" class="bottom-item ${currentPath.startsWith('/martyrs') ? 'is-active' : ''}">${tulipNavSvg}<span>شهدا</span></a>
    <a href="/about" data-nav-path="/about" class="bottom-item ${currentPath === '/about' ? 'is-active' : ''}">${bookNavSvg}<span>درباره</span></a>
    <button type="button" class="bottom-item" data-theme-toggle aria-pressed="false" aria-label="تغییر حالت تیره و روشن">${moonSvg}${sunSvg}<span>حالت تیره</span></button>
    <button type="button" class="bottom-item" id="pwa-install" hidden>${downloadSvg}<span>نصب اپ</span></button>
  </nav>
  <script src="/js/main.js?v=${ASSET_V}" defer></script>
  <script src="/js/jalali-picker.js?v=${ASSET_V}" defer></script>
</body>
</html>`;
}

function martyrCard(martyr, index = 0) {
  return `<article class="mcard rv" style="--d:${(index % 8) * 70}ms">
    <a class="mcard-link" href="/martyrs/${esc(encodeURIComponent(martyr.slug))}" aria-label="مشاهده پروفایل شهید ${esc(martyr.fullName)}">
      <div class="mcard-media">
        <span class="mcard-index" aria-hidden="true">${faIndex(index)}</span>
        ${martyrAvatar(martyr)}
        ${martyr.operation ? `<span class="mcard-op">${esc(martyr.operation)}</span>` : ''}
      </div>
      <div class="mcard-body">
        <h3>شهید ${esc(martyr.fullName)}</h3>
        <p class="mcard-meta">${esc([martyr.role, martyr.birthPlace ? `اهل ${martyr.birthPlace}` : ''].filter(Boolean).join(' ـ '))}</p>
        <p class="mcard-date">شهادت: ${esc(martyr.martyrdomDate || '—')}${martyr.martyrdomPlace ? ` ـ ${esc(martyr.martyrdomPlace)}` : ''}</p>
        <span class="mcard-more">مشاهدهٔ زندگینامه و وصیت‌نامه <span class="arr" aria-hidden="true">←</span></span>
      </div>
    </a>
  </article>`;
}

function homePage({ featured, totalRecords, operations, siteUrl = '', settings = {} }) {
  const siteName = siteNameOf(settings);
  const heroMartyr = featured && featured[0] ? featured[0] : null;
  const heroLines = String(settings.heroTitle || '').split('\n').map((line) => line.trim()).filter(Boolean);
  const heroTitleHtml = heroLines.length
    ? heroLines.map((line, idx) => (idx === heroLines.length - 1 && heroLines.length > 1 ? `<span class="hero-title-accent">${esc(line)}</span>` : esc(line))).join('<br>')
    : esc(siteName);
  const heroQuote = String(settings.heroQuote || '').trim();
  const heroQuoteAuthor = String(settings.heroQuoteAuthor || '').trim();
  const showManifesto = Boolean(String(settings.homeAboutTitle || '').trim() || String(settings.homeAboutText || '').trim());
  const body = `
  <section class="hero">
    <div class="wrap hero-grid">
      <div class="hero-copy">
        ${String(settings.heroKicker || '').trim() ? `<p class="kicker"><span class="kicker-line" aria-hidden="true"></span>${esc(settings.heroKicker)}</p>` : ''}
        <h1 class="hero-title">${heroTitleHtml}</h1>
        ${String(settings.heroLead || '').trim() ? `<p class="hero-lead">${esc(settings.heroLead)}</p>` : ''}
        <form class="hero-search" action="/martyrs" method="get" role="search">
          <label class="sr-only" for="home-q">جستجوی نام شهید</label>
          <input id="home-q" name="q" type="search" placeholder="نام شهید، عملیات یا منطقه را جستجو کنید…" autocomplete="off">
          <button type="submit">جستجو</button>
        </form>
        <div class="hero-stats" aria-label="آمار آرشیو">
          <div class="hstat"><strong>${esc(faNum(totalRecords))}</strong><span>پروندهٔ منتشرشده</span></div>
          <div class="hstat"><strong>${esc(faNum((operations || []).length))}</strong><span>عملیات ثبت‌شده</span></div>
        </div>
      </div>
      <div class="monument rv">
        <div class="arch-frame">
          ${heroMartyr ? martyrAvatar(heroMartyr, 'hero') : tulipSvg}
        </div>
        ${heroMartyr ? `<a class="monument-cap" href="/martyrs/${esc(encodeURIComponent(heroMartyr.slug))}"><small>از پرونده‌های این آرشیو</small><strong>شهید ${esc(heroMartyr.fullName)}</strong></a>` : ''}
        ${heroQuote ? `<blockquote class="hero-quote"><p>«${esc(heroQuote)}»</p>${heroQuoteAuthor ? `<cite>${esc(heroQuoteAuthor)}</cite>` : ''}</blockquote>` : ''}
      </div>
    </div>
  </section>

  ${featured && featured.length ? `<section class="section wrap">
    <div class="sec-head rv">
      <div>
        ${String(settings.featuredKicker || '').trim() ? `<p class="sec-kicker">${esc(settings.featuredKicker)}</p>` : ''}
        <h2>${esc(String(settings.featuredTitle || '').trim() || 'پرونده‌های شهدا')}</h2>
      </div>
      <a class="btn btn--line" href="/martyrs">مشاهدهٔ همهٔ شهدا</a>
    </div>
    <div class="cards">${featured.map((m, idx) => martyrCard(m, idx)).join('')}</div>
  </section>` : ''}

  ${operations && operations.length ? `<section class="ops wrap" aria-label="عملیات‌ها">
    <div class="sec-head sec-head--small rv">
      <div>
        <h2>عملیات‌ها</h2>
      </div>
    </div>
    <div class="ops-index">${operations.map((op) => `<a class="op-row" href="/martyrs?operation=${esc(encodeURIComponent(op))}"><span>${esc(op)}</span><span class="arr" aria-hidden="true">←</span></a>`).join('')}</div>
  </section>` : ''}

  ${showManifesto ? `<section class="manifesto">
    <div class="wrap manifesto-grid manifesto-grid--single">
      <div class="rv">
        ${String(settings.homeAboutTitle || '').trim() ? `<h2>${esc(settings.homeAboutTitle)}</h2>` : ''}
        ${String(settings.homeAboutText || '').trim() ? paragraphs(settings.homeAboutText) : ''}
        <a class="btn btn--gold" href="/about">دربارهٔ این آرشیو</a>
      </div>
    </div>
  </section>` : ''}`;
  return publicLayout({
    title: '', body, currentPath: '/', canonicalPath: '/', siteUrl, settings,
    jsonLd: siteUrl ? {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      '@id': `${siteUrl}/#website`,
      url: `${siteUrl}/`,
      name: siteName,
      inLanguage: 'fa-IR',
      potentialAction: {
        '@type': 'SearchAction',
        target: `${siteUrl}/martyrs?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    } : null,
  });
}

function pageUrl(page, { q = '', operation = '', role = '' } = {}) {
  const params = new URLSearchParams();
  if (page > 1) params.set('page', String(page));
  if (q) params.set('q', q);
  if (operation) params.set('operation', operation);
  if (role) params.set('role', role);
  const qs = params.toString();
  return `/martyrs${qs ? `?${qs}` : ''}`;
}

function martyrListPage({ items, total, q, operation, role, operations, roles, page, totalPages, siteUrl = '', settings = {} }) {
  const siteName = siteNameOf(settings);
  const body = `
  <section class="page-hero">
    <div class="wrap">
      <p class="sec-kicker sec-kicker--light">آرشیو شهدا</p>
      <h1>${esc(siteName)}</h1>
      ${String(settings.listIntro || '').trim() ? `<p>${esc(settings.listIntro)}</p>` : ''}
    </div>
  </section>
  <section class="wrap section--tight">
    <form class="filters" action="/martyrs" method="get" role="search">
      <div class="filter-field filter-field--grow">
        <label for="f-q">جستجو</label>
        <input id="f-q" name="q" type="search" value="${esc(q)}" placeholder="نام شهید، نام پدر، محل تولد…">
      </div>
      <div class="filter-field">
        <label for="f-op">عملیات</label>
        <select id="f-op" name="operation">
          <option value="">همهٔ عملیات‌ها</option>
          ${operations.map((op) => `<option value="${esc(op)}" ${operation === op ? 'selected' : ''}>${esc(op)}</option>`).join('')}
        </select>
      </div>
      <div class="filter-field">
        <label for="f-role">سمت</label>
        <select id="f-role" name="role">
          <option value="">همهٔ سمت‌ها</option>
          ${roles.map((r) => `<option value="${esc(r)}" ${role === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}
        </select>
      </div>
      <button class="btn btn--dark" type="submit">جستجو و فیلتر</button>
      ${(q || operation || role) ? '<a class="btn btn--ghost" href="/martyrs">حذف فیلترها</a>' : ''}
    </form>

    <p class="results-count">${esc(faNum(total))} پرونده پیدا شد</p>
    <div class="cards">
      ${items.map((m, i) => martyrCard(m, i)).join('') || '<div class="empty-state"><h3>شهیدی پیدا نشد</h3><p>عبارت دیگری را امتحان کنید یا فیلترها را حذف کنید.</p></div>'}
    </div>

    ${totalPages > 1 ? `<nav class="pager" aria-label="صفحه‌بندی">
      ${page > 1 ? `<a href="${esc(pageUrl(page - 1, { q, operation, role }))}">← صفحهٔ قبل</a>` : '<span class="is-disabled">← صفحهٔ قبل</span>'}
      <span>صفحهٔ ${esc(faNum(page))} از ${esc(faNum(totalPages))}</span>
      ${page < totalPages ? `<a href="${esc(pageUrl(page + 1, { q, operation, role }))}">صفحهٔ بعد →</a>` : '<span class="is-disabled">صفحهٔ بعد →</span>'}
    </nav>` : ''}
  </section>`;
  return publicLayout({
    title: 'فهرست شهدا',
    description: 'فهرست شهدای شهرستان بهاباد استان یزد همراه با زندگینامه و وصیت‌نامه.',
    body,
    currentPath: '/martyrs',
    settings,
    canonicalPath: page > 1 ? `/martyrs?page=${page}` : '/martyrs',
    robotsMeta: (q || operation || role) ? 'noindex,follow' : 'index,follow',
    siteUrl,
    jsonLd: siteUrl ? {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'CollectionPage', '@id': `${siteUrl}/martyrs#list`, url: `${siteUrl}/martyrs`, name: 'فهرست شهدای شهرستان بهاباد', inLanguage: 'fa-IR' },
        { '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'خانه', item: `${siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: 'شهدا', item: `${siteUrl}/martyrs` },
        ] },
      ],
    } : null,
  });
}

function factItem(label, value) {
  if (!value) return '';
  return `<div class="fact"><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`;
}

function martyrDetailPage({ martyr, related, siteUrl = '', settings = {} }) {
  const facts = [
    factItem('نام پدر', martyr.fatherName),
    factItem('تاریخ تولد', martyr.birthDate),
    factItem('محل تولد', martyr.birthPlace),
    factItem('تاریخ شهادت', martyr.martyrdomDate),
    factItem('محل شهادت', martyr.martyrdomPlace),
    factItem('عملیات', martyr.operation),
    factItem('سمت / نقش', martyr.role),
  ].join('');
  const fallbackDesc = String(settings.siteDescription || '').trim() || `شهید ${martyr.fullName}`;
  const description = `${martyr.biography || fallbackDesc}`.replace(/\s+/g, ' ').slice(0, 160);
  const body = `
  <section class="mhero">
    <div class="wrap">
      <nav class="crumbs" aria-label="مسیر صفحه">
        <a href="/">خانه</a><span aria-hidden="true">/</span><a href="/martyrs">شهدا</a><span aria-hidden="true">/</span><span>شهید ${esc(martyr.fullName)}</span>
      </nav>
      <div class="mhero-grid">
        <div class="mhero-arch">${martyrAvatar(martyr, 'hero')}</div>
        <div class="mhero-info">
          ${martyr.operation ? `<span class="op-tag">${esc(martyr.operation)}</span>` : ''}
          <h1>شهید ${esc(martyr.fullName)}</h1>
          <p class="mhero-sub">${esc([martyr.role, martyr.birthPlace, martyr.martyrdomPlace].filter(Boolean).join(' ـ '))}</p>
          <p class="mhero-desc">زندگینامه، وصیت‌نامه و یاد شهید ${esc(martyr.fullName)} از شهدای شهرستان بهاباد استان یزد.</p>
          <div class="mhero-actions">
            <button class="btn btn--gold" type="button" data-copy-link>کپی لینک این صفحه</button>
            <a class="btn btn--ghostlight" href="/martyrs">بازگشت به فهرست شهدا</a>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="wrap mcontent">
    ${facts ? `<aside class="facts" aria-label="مشخصات شهید"><h2>مشخصات شهید</h2><dl>${facts}</dl></aside>` : ''}
    <div class="mtext">
      ${martyr.biography ? `<section class="reading"><p class="sec-kicker">زندگینامه</p><h2>زندگی و شهادت شهید ${esc(martyr.fullName)}</h2><div class="reading-body">${paragraphs(martyr.biography)}</div></section>` : ''}
      ${(martyr.testament || martyr.hasTestamentFile) ? `<section class="reading will"><p class="sec-kicker">وصیت‌نامه</p><h2>وصیت‌نامهٔ شهید ${esc(martyr.fullName)}</h2>${martyr.testament ? `<div class="will-body">${paragraphs(martyr.testament)}</div>` : ''}${martyr.hasTestamentFile ? `<div class="will-file"><p class="will-file-text">نسخهٔ فایل وصیت‌نامهٔ شهید ${esc(martyr.fullName)} را می‌توانید در صفحهٔ جدید مشاهده یا دانلود کنید.</p><a class="btn btn--dark" href="/martyrs/${esc(encodeURIComponent(martyr.slug))}/testament-file" target="_blank" rel="noopener">مشاهده / دانلود فایل وصیت‌نامه</a></div>` : ''}</section>` : ''}
    </div>
  </section>

  ${related && related.length ? `<section class="wrap section--tight">
    <div class="sec-head rv"><div><p class="sec-kicker">یاد یاران</p><h2>دیگر شهدای آرشیو</h2></div></div>
    <div class="cards">${related.map((m, i) => martyrCard(m, i)).join('')}</div>
  </section>` : ''}`;
  const martyrPath = `/martyrs/${encodeURIComponent(martyr.slug)}`;
  const absoluteImage = martyr.hasImage
    ? `${siteUrl}${martyrPath}/image`
    : (/^https?:\/\//i.test(martyr.imageUrl || '') ? martyr.imageUrl : '');
  const person = {
    '@type': 'Person',
    '@id': `${siteUrl}${martyrPath}#person`,
    name: martyr.fullName,
    url: `${siteUrl}${martyrPath}`,
    description,
    inLanguage: 'fa-IR',
    ...(absoluteImage ? { image: absoluteImage } : {}),
    ...(martyr.role ? { jobTitle: martyr.role } : {}),
    ...(martyr.birthPlace ? { birthPlace: { '@type': 'Place', name: martyr.birthPlace } } : {}),
    ...(martyr.martyrdomPlace ? { deathPlace: { '@type': 'Place', name: martyr.martyrdomPlace } } : {}),
    ...(martyr.fatherName ? { parent: { '@type': 'Person', name: martyr.fatherName } } : {}),
  };
  return publicLayout({
    title: `شهید ${martyr.fullName}`,
    description,
    body,
    currentPath: '/martyrs',
    canonicalPath: martyrPath,
    siteUrl,
    ogType: 'article',
    ogImage: absoluteImage,
    settings,
    jsonLd: siteUrl ? {
      '@context': 'https://schema.org',
      '@graph': [
        person,
        { '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'خانه', item: `${siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: 'شهدا', item: `${siteUrl}/martyrs` },
          { '@type': 'ListItem', position: 3, name: `شهید ${martyr.fullName}`, item: `${siteUrl}${martyrPath}` },
        ] },
      ],
    } : null,
  });
}

function aboutPage(siteUrl = '', settings = {}) {
  const siteName = siteNameOf(settings);
  const aboutTitle = String(settings.aboutTitle || '').trim() || `دربارهٔ ${siteName}`;
  const aboutText = String(settings.aboutText || '').trim();
  const body = `
  <section class="page-hero">
    <div class="wrap">
      <p class="sec-kicker sec-kicker--light">درباره</p>
      <h1>${esc(aboutTitle)}</h1>
    </div>
  </section>
  <section class="wrap stack">
    ${aboutText ? `<article class="reading rv"><h2>${esc(aboutTitle)}</h2><div class="reading-body">${paragraphs(aboutText)}</div></article>` : '<div class="empty-state"><h3>هنوز محتوایی ثبت نشده است</h3><p>مدیر سایت می‌تواند متن این صفحه را از بخش «تنظیمات سایت» در پنل مدیریت بنویسد.</p></div>'}
  </section>`;
  return publicLayout({
    title: aboutTitle,
    description: String(settings.siteDescription || '').trim(),
    body,
    currentPath: '/about',
    canonicalPath: '/about',
    siteUrl,
    settings,
    jsonLd: siteUrl ? {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'WebPage', '@id': `${siteUrl}/about#webpage`, url: `${siteUrl}/about`, name: aboutTitle, inLanguage: 'fa-IR' },
        { '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'خانه', item: `${siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: 'درباره', item: `${siteUrl}/about` },
        ] },
      ],
    } : null,
  });
}

function notFoundPage(settings = {}) {
  const body = `<section class="wrap oops">
    <div class="oops-num" aria-hidden="true">۴۰۴</div>
    <h1>این صفحه پیدا نشد</h1>
    <p>ممکن است لینک تغییر کرده باشد یا پروندهٔ شهید هنوز منتشر نشده باشد.</p>
    <a class="btn btn--dark" href="/martyrs">مشاهدهٔ فهرست شهدا</a>
  </section>`;
  return publicLayout({ title: 'صفحه پیدا نشد', description: 'صفحه مورد نظر یافت نشد.', body, currentPath: '/', robotsMeta: 'noindex,follow', settings });
}

function errorPage(settings = {}) {
  const body = `<section class="wrap oops">
    <h1>خطایی رخ داد</h1>
    <p>لطفاً چند دقیقهٔ دیگر دوباره تلاش کنید.</p>
    <a class="btn btn--dark" href="/">بازگشت به خانه</a>
  </section>`;
  return publicLayout({ title: 'خطای سرور', description: 'خطایی رخ داد.', body, currentPath: '/', robotsMeta: 'noindex,follow', settings });
}

function loginPage({ csrfToken, error = '', next = '/admin', settings = {} }) {
  const siteName = siteNameOf(settings);
  const body = `<section class="login-wrap">
    <div class="login-card rv">
      <div class="login-mark">${tulipSvg}</div>
      <p class="sec-kicker">${esc(siteName)}</p>
      <h1>ورود به پنل مدیریت</h1>
      ${error ? `<div class="alert alert-danger" role="alert">${esc(error)}</div>` : ''}
      <form method="post" action="/admin/login" autocomplete="on">
        <input type="hidden" name="_csrf" value="${esc(csrfToken)}">
        <input type="hidden" name="next" value="${esc(next)}">
        <label for="username">نام کاربری</label>
        <input id="username" name="username" type="text" required autocomplete="username" dir="ltr" style="text-align:left">
        <label for="password">رمز عبور</label>
        <input id="password" name="password" type="password" required autocomplete="current-password" dir="ltr" style="text-align:left">
        <button class="btn btn--dark btn--block" type="submit">ورود امن</button>
      </form>
      <a class="back-link" href="/">بازگشت به سایت</a>
    </div>
  </section>`;
  return publicLayout({ title: 'ورود مدیر', description: 'ورود مدیران آرشیو شهدای بهاباد.', body, currentPath: '/admin/login', robotsMeta: 'noindex,nofollow', settings });
}

// ---------------- Admin ----------------

function adminLayout({ title, admin, body, currentPath = '/admin', csrfToken, notice = '' }) {
  const year = esc(currentPersianYear());
  return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)} | پنل مدیریت شهدای بهاباد</title>
  <meta name="robots" content="noindex,nofollow">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <script src="/js/theme-init.js"></script>
  <link rel="stylesheet" href="/css/style.css?v=${ASSET_V}">
</head>
<body class="admin-body">
  <a class="skip-link" href="#main">پرش به محتوای اصلی</a>
  <div class="scroll-progress" data-scroll-progress aria-hidden="true"></div>
  <div class="admin-shell">
    <aside class="side">
      <a class="side-brand" href="/admin">${tulipSvg}<span><strong>پنل مدیریت</strong><small>آرشیو شهدای بهاباد</small></span></a>
      <nav class="side-nav" aria-label="منوی پنل مدیریت">
        <a href="/admin" class="${currentPath === '/admin' ? 'is-active' : ''}">${icoGrid}<span>داشبورد</span></a>
        <a href="/admin/martyrs" class="${currentPath.startsWith('/admin/martyrs') ? 'is-active' : ''}">${icoBook}<span>پرونده‌های شهدا</span></a>
        <a href="/admin/martyrs/new" class="${currentPath === '/admin/martyrs/new' ? 'is-active' : ''}">${icoPlus}<span>افزودن شهید جدید</span></a>
        <a href="/admin/users" class="${currentPath.startsWith('/admin/users') ? 'is-active' : ''}">${icoUsers}<span>مدیران سایت</span></a>
        <a href="/admin/account" class="${currentPath.startsWith('/admin/account') ? 'is-active' : ''}">${icoUser}<span>حساب من</span></a>
        <a href="/admin/settings" class="${currentPath.startsWith('/admin/settings') ? 'is-active' : ''}">${icoSliders}<span>تنظیمات سایت</span></a>
        <a href="/admin/audit" class="${currentPath.startsWith('/admin/audit') ? 'is-active' : ''}">${icoActivity}<span>گزارش فعالیت‌ها</span></a>
        <a href="/" target="_blank" rel="noopener">${icoExternal}<span>مشاهدهٔ سایت</span></a>
      </nav>
      <div class="side-user">
        <span>مدیر واردشده</span>
        <strong>${esc(admin.displayName || admin.username)}</strong>
        <small dir="ltr">${esc(admin.username)}</small>
        ${themeToggleButton('theme-toggle--side')}
        <form method="post" action="/admin/logout">
          <input type="hidden" name="_csrf" value="${esc(csrfToken)}">
          <button class="btn btn--danger-soft btn--block" type="submit">خروج از پنل</button>
        </form>
      </div>
    </aside>
    <main class="amain" id="main">
      <h1 class="admin-title">${esc(title)}</h1>
      ${notice ? `<div class="alert alert-success" role="status">${esc(notice)}</div>` : ''}
      ${body}
      <footer class="admin-foot">آرشیو شهدای شهرستان بهاباد ـ ${year}</footer>
    </main>
  </div>
  <script src="/js/main.js?v=${ASSET_V}" defer></script>
  <script src="/js/jalali-picker.js?v=${ASSET_V}" defer></script>
</body>
</html>`;
}

function dashboardPage({ admin, csrfToken, stats, modeLabel, dbWarning, recentMartyrs, recentAudit, notice }) {
  const body = `
    ${dbWarning ? `<div class="alert alert-warning"><strong>هشدار دیتابیس:</strong> ${esc(dbWarning)}</div>` : ''}
    <section class="stats" aria-label="آمار کلی">
      <div class="stat"><span>کل پرونده‌های شهدا</span><strong>${esc(faNum(stats.totalMartyrs))}</strong></div>
      <div class="stat"><span>منتشرشده در سایت</span><strong>${esc(faNum(stats.publishedMartyrs))}</strong></div>
      <div class="stat"><span>مدیران پنل</span><strong>${esc(faNum(stats.totalUsers))}</strong></div>
      <div class="stat"><span>وضعیت دیتابیس</span><strong class="stat--small">${esc(modeLabel)}</strong></div>
    </section>

    <section class="panel">
      <div class="panel-head"><h2>دسترسی سریع</h2></div>
      <div class="quick">
        <a class="btn btn--dark" href="/admin/martyrs/new">افزودن شهید جدید</a>
        <a class="btn btn--line" href="/admin/martyrs">مدیریت پرونده‌ها</a>
        <a class="btn btn--line" href="/admin/export.json">خروجی JSON از داده‌ها</a>
        <a class="btn btn--line" href="/admin/export.csv">خروجی Excel/CSV</a>
      </div>
    </section>

    <div class="two-col">
      <section class="panel">
        <div class="panel-head"><h2>آخرین پرونده‌ها</h2><a href="/admin/martyrs">همهٔ پرونده‌ها</a></div>
        ${recentMartyrs.length ? `<ul class="mini-list">${recentMartyrs.map((m) => `<li><span>شهید ${esc(m.fullName)}</span><small>${m.isPublished ? 'منتشرشده' : 'پیش‌نویس'}</small></li>`).join('')}</ul>` : '<p class="muted">هنوز پرونده‌ای ثبت نشده است.</p>'}
      </section>
      <section class="panel">
        <div class="panel-head"><h2>آخرین فعالیت‌ها</h2><a href="/admin/audit">گزارش کامل</a></div>
        ${recentAudit.length ? `<ul class="mini-list">${recentAudit.map((a) => `<li><span>${esc(a.action)}</span><small>${esc(formatDateTime(a.createdAt))}</small></li>`).join('')}</ul>` : '<p class="muted">فعالیتی ثبت نشده است.</p>'}
      </section>
    </div>`;
  return adminLayout({ title: 'داشبورد', admin, body, currentPath: '/admin', csrfToken, notice });
}

const icoCalendar = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>`;

function datePickerButton(id, label) {
  return `<button type="button" class="date-btn" data-date-picker-btn data-target="${id}" aria-label="انتخاب ${label} از تقویم" aria-haspopup="dialog" aria-expanded="false" title="انتخاب از تقویم">${icoCalendar}</button>`;
}

function martyrFormFields({ martyr = {}, errors = [] }) {
  const v = (field) => esc(martyr[field] ?? '');
  return `
  ${errors.length ? `<div class="alert alert-danger" role="alert"><strong>لطفاً خطاهای زیر را اصلاح کنید:</strong><ul>${errors.map((e) => `<li>${esc(e)}</li>`).join('')}</ul></div>` : ''}
  <fieldset class="group">
    <legend>اطلاعات هویتی</legend>
    <div class="fgrid">
      <div class="field field--wide">
        <label for="fullName">نام و نام خانوادگی شهید *</label>
        <input id="fullName" name="fullName" type="text" required maxlength="120" value="${v('fullName')}" placeholder="نام کامل شهید">
      </div>
      <div class="field">
        <label for="fatherName">نام پدر</label>
        <input id="fatherName" name="fatherName" type="text" maxlength="80" value="${v('fatherName')}">
      </div>
      <div class="field">
        <label for="role">سمت / نقش</label>
        <input id="role" name="role" type="text" maxlength="80" value="${v('role')}" placeholder="طلبه، دانش‌آموز، جهادگر، پاسدار…">
      </div>
      <div class="field">
        <label for="birthDate">تاریخ تولد</label>
        <div class="date-field">
          <input id="birthDate" name="birthDate" type="text" maxlength="30" value="${v('birthDate')}" placeholder="۱۳۴۶ یا ۱۳۴۶/۰۲/۱۰" autocomplete="off" inputmode="numeric" data-jalali-date>
          ${datePickerButton('birthDate', 'تاریخ تولد')}
        </div>
        <small class="hint">دستی بنویسید یا از تقویم انتخاب کنید؛ برای دانستن فقط سال، کافی است سال را بنویسید.</small>
      </div>
      <div class="field">
        <label for="birthPlace">محل تولد</label>
        <input id="birthPlace" name="birthPlace" type="text" maxlength="120" value="${v('birthPlace')}" placeholder="بهاباد">
      </div>
      <div class="field">
        <label for="slug">نشانی اینترنتی (slug)</label>
        <input id="slug" name="slug" type="text" maxlength="100" dir="ltr" style="text-align:left" value="${v('slug')}" placeholder="اگر خالی بماند خودکار ساخته می‌شود">
        <small class="hint">فقط حروف انگلیسی، عدد و خط تیره؛ مثلاً mohammad-mehdi-jalili</small>
      </div>
      <div class="field">
        <label for="imageUrl">لینک تصویر شهید</label>
        <input id="imageUrl" name="imageUrl" type="url" maxlength="2048" dir="ltr" style="text-align:left" value="${v('imageUrl')}" placeholder="https://…">
        <small class="hint">اگر از بخش «تصویر شهید» در پایین فرم عکس آپلود کرده‌اید، این فیلد را خالی بگذارید؛ در غیر این صورت لینک تصویر خارجی را اینجا بیاورید.</small>
      </div>
    </div>
  </fieldset>

  <fieldset class="group">
    <legend>شهادت</legend>
    <div class="fgrid">
      <div class="field">
        <label for="martyrdomDate">تاریخ شهادت</label>
        <div class="date-field">
          <input id="martyrdomDate" name="martyrdomDate" type="text" maxlength="30" value="${v('martyrdomDate')}" placeholder="۱۳۶۵/۱۰/۱۸" autocomplete="off" inputmode="numeric" data-jalali-date>
          ${datePickerButton('martyrdomDate', 'تاریخ شهادت')}
        </div>
        <small class="hint">دستی بنویسید یا از تقویم انتخاب کنید.</small>
      </div>
      <div class="field">
        <label for="martyrdomPlace">محل شهادت</label>
        <input id="martyrdomPlace" name="martyrdomPlace" type="text" maxlength="120" value="${v('martyrdomPlace')}" placeholder="شلمچه">
      </div>
      <div class="field">
        <label for="operation">عملیات</label>
        <input id="operation" name="operation" type="text" maxlength="120" value="${v('operation')}" placeholder="کربلای ۵">
      </div>
    </div>
  </fieldset>

  <fieldset class="group">
    <legend>متن‌ها</legend>
    <div class="field">
      <label for="biography">زندگینامه</label>
      <textarea id="biography" name="biography" rows="10" maxlength="20000" placeholder="زندگینامهٔ شهید را اینجا بنویسید؛ برای پاراگراف جدید یک خط خالی بگذارید.">${esc(martyr.biography || '')}</textarea>
    </div>
    <div class="field">
      <label for="testament">متن وصیت‌نامه</label>
      <textarea id="testament" name="testament" rows="12" maxlength="20000" placeholder="متن وصیت‌نامهٔ شهید را اینجا بنویسید.">${esc(martyr.testament || '')}</textarea>
    </div>
    <div class="field">
      <label for="testamentFile">فایل وصیت‌نامه (اختیاری — PDF، تصویر یا متن)</label>
      <input id="testamentFile" name="testamentFile" type="file" accept=".pdf,.txt,image/png,image/jpeg,image/webp,image/gif">
      <small class="hint">علاوه بر متن بالا می‌توانید اسکن یا فایل وصیت‌نامه را هم پیوست کنید؛ حداکثر حجم ۵ مگابایت. در صفحهٔ شهید، متن وصیت‌نامه نمایش داده می‌شود و فایل هم با دکمهٔ «مشاهده / دانلود فایل وصیت‌نامه» در دسترس است. اگر فایل جدیدی انتخاب نکنید، فایل فعلی باقی می‌ماند.</small>
      ${martyr.hasTestamentFile && martyr.slug ? `<div class="file-current"><span class="file-current-name">فایل فعلی: ${esc(martyr.testamentFilename || 'فایل وصیت‌نامه')}</span><a class="btn btn--small btn--line" href="/martyrs/${esc(encodeURIComponent(martyr.slug))}/testament-file" target="_blank" rel="noopener">مشاهده فایل فعلی</a><label class="check check--inline"><input type="checkbox" name="removeTestamentFile" value="on"><span>حذف فایل وصیت‌نامهٔ فعلی</span></label></div>` : ''}
    </div>
  </fieldset>

  <fieldset class="group">
    <legend>انتشار</legend>
    <div class="fgrid">
      <div class="field">
        <label for="sortOrder">ترتیب نمایش</label>
        <input id="sortOrder" name="sortOrder" type="number" min="0" max="9999" value="${esc(martyr.sortOrder ?? 0)}">
        <small class="hint">عدد کمتر، زودتر در فهرست نمایش داده می‌شود.</small>
      </div>
      <label class="check">
        <input type="checkbox" name="isPublished" ${martyr.isPublished === false ? '' : 'checked'}>
        <span>منتشر شود (در سایت عمومی و گوگل دیده شود)</span>
      </label>
    </div>
  </fieldset>

  <fieldset class="group">
    <legend>تصویر شهید</legend>
    <div class="field">
      <label for="image">آپلود مستقیم تصویر (ذخیره در دیتابیس)</label>
      <input id="image" name="image" type="file" accept="image/jpeg,image/png,image/webp,image/gif">
      <small class="hint">عکس مستقیماً داخل دیتابیس ذخیره می‌شود و نیازی به لینک خارجی نیست. حداکثر حجم مجاز ۲ مگابایت است و فرمت‌های JPG، PNG، WebP و GIF پشتیبانی می‌شوند. اگر فایل جدیدی انتخاب نکنید، تصویر فعلی باقی می‌ماند.</small>
      ${martyr.hasImage && martyr.slug ? `<div class="current-image"><img id="image-preview" class="form-thumb" src="/martyrs/${esc(encodeURIComponent(martyr.slug))}/image" alt="تصویر فعلی شهید ${esc(martyr.fullName || '')}"><label class="check check--inline"><input type="checkbox" name="removeImage" value="on"><span>حذف تصویر آپلودشدهٔ فعلی</span></label></div>` : '<img id="image-preview" class="form-thumb" alt="" hidden>'}
    </div>
  </fieldset>`;
}

function martyrFormPage({ admin, csrfToken, martyr = {}, errors = [], isEdit = false, notice = '' }) {
  const action = isEdit ? `/admin/martyrs/${esc(martyr.id)}` : '/admin/martyrs';
  const body = `
    <form class="form" method="post" action="${action}" enctype="multipart/form-data">
      <input type="hidden" name="_csrf" value="${esc(csrfToken)}">
      ${martyrFormFields({ martyr, errors })}
      <div class="form-actions">
        <button class="btn btn--dark" type="submit">${isEdit ? 'ذخیرهٔ تغییرات' : 'ثبت پروندهٔ شهید'}</button>
        <a class="btn btn--ghost" href="/admin/martyrs">انصراف</a>
      </div>
    </form>`;
  return adminLayout({
    title: isEdit ? `ویرایش شهید ${martyr.fullName || ''}` : 'افزودن شهید جدید',
    admin, body, currentPath: isEdit ? '/admin/martyrs' : '/admin/martyrs/new', csrfToken, notice,
  });
}

function adminMartyrsPage({ admin, csrfToken, items, total, q, page, totalPages, notice }) {
  const body = `
    <div class="toolbar">
      <form class="toolbar-search" action="/admin/martyrs" method="get" role="search">
        <input type="search" name="q" value="${esc(q)}" placeholder="جستجو در نام شهدا…" aria-label="جستجو">
        <button class="btn btn--dark" type="submit">جستجو</button>
        ${q ? '<a class="btn btn--ghost" href="/admin/martyrs">حذف جستجو</a>' : ''}
      </form>
      <a class="btn btn--gold" href="/admin/martyrs/new">+ افزودن شهید جدید</a>
    </div>
    <p class="muted">${esc(faNum(total))} پرونده</p>
    <section class="panel tbl-panel">
      <div class="twrap">
      <table class="tbl">
        <thead><tr><th>شهید</th><th>عملیات / سمت</th><th>تاریخ شهادت</th><th>وضعیت</th><th>عملیات</th></tr></thead>
        <tbody>
          ${items.map((m) => `<tr>
            <td data-label="شهید"><strong>شهید ${esc(m.fullName)}</strong><small dir="ltr">${esc(m.slug)}</small>${m.hasTestamentFile ? '<span class="tag tag--file">فایل وصیت‌نامه دارد</span>' : ''}</td>
            <td data-label="عملیات / سمت">${esc([m.operation, m.role].filter(Boolean).join(' ـ ') || '—')}</td>
            <td data-label="تاریخ شهادت">${esc(m.martyrdomDate || '—')}</td>
            <td data-label="وضعیت"><span class="tag ${m.isPublished ? 'tag--ok' : 'tag--draft'}">${m.isPublished ? 'منتشرشده' : 'پیش‌نویس'}</span></td>
            <td class="row-actions" data-label="عملیات">
              <a class="btn btn--small btn--line" href="/admin/martyrs/${esc(m.id)}/edit">ویرایش</a>
              ${m.isPublished ? `<a class="btn btn--small btn--ghost" href="/martyrs/${esc(encodeURIComponent(m.slug))}" target="_blank" rel="noopener">مشاهده</a>` : ''}
              <form method="post" action="/admin/martyrs/${esc(m.id)}/delete" data-confirm="این پروندهٔ شهید حذف شود؟ این کار قابل برگشت نیست.">
                <input type="hidden" name="_csrf" value="${esc(csrfToken)}">
                <button class="btn btn--small btn--danger-soft" type="submit">حذف</button>
              </form>
            </td>
          </tr>`).join('') || '<tr><td colspan="5" class="empty-cell">پرونده‌ای پیدا نشد.</td></tr>'}
        </tbody>
      </table>
      </div>
      ${totalPages > 1 ? `<nav class="pager admin-pager" aria-label="صفحه‌بندی مدیران">
        ${page > 1 ? `<a href="/admin/martyrs?page=${esc(page - 1)}${q ? `&q=${esc(encodeURIComponent(q))}` : ''}">← قبلی</a>` : ''}
        <span>صفحهٔ ${esc(faNum(page))} از ${esc(faNum(totalPages))}</span>
        ${page < totalPages ? `<a href="/admin/martyrs?page=${esc(page + 1)}${q ? `&q=${esc(encodeURIComponent(q))}` : ''}">بعدی →</a>` : ''}
      </nav>` : ''}
    </section>`;
  return adminLayout({ title: 'پرونده‌های شهدا', admin, body, currentPath: '/admin/martyrs', csrfToken, notice });
}

function usersPage({ admin, csrfToken, users, errors = [], old = {}, notice = '' }) {
  const body = `
    ${errors.length ? `<div class="alert alert-danger" role="alert"><ul>${errors.map((e) => `<li>${esc(e)}</li>`).join('')}</ul></div>` : ''}
    <section class="panel">
      <div class="panel-head"><h2>افزودن مدیر جدید</h2></div>
      <form method="post" action="/admin/users" class="form form--compact">
        <input type="hidden" name="_csrf" value="${esc(csrfToken)}">
        <div class="fgrid">
          <div class="field">
            <label for="new-username">نام کاربری *</label>
            <input id="new-username" name="username" type="text" required maxlength="32" dir="ltr" style="text-align:left" value="${esc(old.username || '')}" placeholder="username">
            <small class="hint">فقط انگلیسی، عدد و نقطه/خط تیره/آندرلاین؛ ۳ تا ۳۲ نویسه</small>
          </div>
          <div class="field">
            <label for="new-display">نام نمایشی</label>
            <input id="new-display" name="displayName" type="text" maxlength="80" value="${esc(old.displayName || '')}" placeholder="نام مدیر">
          </div>
          <div class="field">
            <label for="new-password">رمز عبور *</label>
            <input id="new-password" name="password" type="password" required minlength="10" autocomplete="new-password" dir="ltr" style="text-align:left">
            <small class="hint">حداقل ۱۰ نویسه؛ ترکیب حرف و عدد و نشانه بهتر است.</small>
          </div>
          <div class="field">
            <label for="new-confirm">تکرار رمز عبور *</label>
            <input id="new-confirm" name="confirmPassword" type="password" required minlength="10" autocomplete="new-password" dir="ltr" style="text-align:left">
          </div>
        </div>
        <button class="btn btn--dark" type="submit">ساخت مدیر</button>
      </form>
    </section>

    <section class="panel tbl-panel">
      <div class="panel-head"><h2>مدیران فعلی</h2></div>
      <div class="twrap">
      <table class="tbl">
        <thead><tr><th>مدیر</th><th>آخرین ورود</th><th>وضعیت</th><th>عملیات</th></tr></thead>
        <tbody>
          ${users.map((u) => {
            const isSelf = u.id === admin.id;
            return `<tr>
              <td data-label="مدیر"><strong>${esc(u.displayName || u.username)}</strong><small dir="ltr">${esc(u.username)}${isSelf ? ' (شما)' : ''}</small></td>
              <td data-label="آخرین ورود">${esc(u.lastLoginAt ? formatDateTime(u.lastLoginAt) : '—')}</td>
              <td data-label="وضعیت"><span class="tag ${u.isActive ? 'tag--ok' : 'tag--draft'}">${u.isActive ? 'فعال' : 'غیرفعال'}</span></td>
              <td data-label="عملیات">
                <div class="row-actions">
                  <details class="inline-details">
                    <summary class="btn btn--small btn--line">تغییر رمز</summary>
                    <form method="post" action="/admin/users/${esc(u.id)}/password" class="inline-form">
                      <input type="hidden" name="_csrf" value="${esc(csrfToken)}">
                      ${isSelf ? '<input type="password" name="currentPassword" required minlength="10" placeholder="رمز فعلی" autocomplete="current-password" dir="ltr">' : ''}
                      <input type="password" name="password" required minlength="10" placeholder="رمز جدید" autocomplete="new-password" dir="ltr">
                      <input type="password" name="confirmPassword" required minlength="10" placeholder="تکرار رمز" autocomplete="new-password" dir="ltr">
                      <button class="btn btn--small btn--dark" type="submit">ثبت رمز</button>
                    </form>
                  </details>
                  <form method="post" action="/admin/users/${esc(u.id)}/toggle-active" data-confirm="${u.isActive ? 'این مدیر غیرفعال شود؟' : 'این مدیر فعال شود؟'}">
                    <input type="hidden" name="_csrf" value="${esc(csrfToken)}">
                    <button class="btn btn--small btn--ghost" type="submit" ${isSelf ? 'disabled title="نمی‌توانید حساب خودتان را غیرفعال کنید"' : ''}>${u.isActive ? 'غیرفعال‌کردن' : 'فعال‌کردن'}</button>
                  </form>
                  <form method="post" action="/admin/users/${esc(u.id)}/delete" data-confirm="این مدیر حذف شود؟">
                    <input type="hidden" name="_csrf" value="${esc(csrfToken)}">
                    <button class="btn btn--small btn--danger-soft" type="submit" ${isSelf ? 'disabled title="نمی‌توانید خودتان را حذف کنید"' : ''}>حذف</button>
                  </form>
                </div>
              </td>
            </tr>`;
          }).join('') || '<tr><td colspan="4" class="empty-cell">مدیر فعالی نیست.</td></tr>'}
        </tbody>
      </table>
      </div>
    </section>`;
  return adminLayout({ title: 'مدیران سایت', admin, body, currentPath: '/admin/users', csrfToken, notice });
}

function accountPage({ admin, csrfToken, errors = [], notice = '' }) {
  const body = `
    ${errors.length ? `<div class="alert alert-danger" role="alert"><ul>${errors.map((e) => `<li>${esc(e)}</li>`).join('')}</ul></div>` : ''}
    <section class="panel">
      <div class="panel-head"><h2>مشخصات حساب</h2></div>
      <p>نام کاربری: <code dir="ltr">${esc(admin.username)}</code></p>
      <form method="post" action="/admin/account/profile" class="form form--compact">
        <input type="hidden" name="_csrf" value="${esc(csrfToken)}">
        <div class="field">
          <label for="displayName">نام نمایشی</label>
          <input id="displayName" name="displayName" type="text" required maxlength="80" value="${esc(admin.displayName || '')}">
        </div>
        <button class="btn btn--dark" type="submit">ذخیرهٔ نام نمایشی</button>
      </form>
    </section>
    <section class="panel">
      <div class="panel-head"><h2>تغییر رمز عبور</h2></div>
      <form method="post" action="/admin/account/password" class="form form--compact">
        <input type="hidden" name="_csrf" value="${esc(csrfToken)}">
        <div class="fgrid">
          <div class="field">
            <label for="currentPassword">رمز فعلی *</label>
            <input id="currentPassword" name="currentPassword" type="password" required autocomplete="current-password" dir="ltr" style="text-align:left">
          </div>
          <div class="field">
            <label for="password">رمز جدید *</label>
            <input id="password" name="password" type="password" required minlength="10" autocomplete="new-password" dir="ltr" style="text-align:left">
          </div>
          <div class="field">
            <label for="confirmPassword">تکرار رمز جدید *</label>
            <input id="confirmPassword" name="confirmPassword" type="password" required minlength="10" autocomplete="new-password" dir="ltr" style="text-align:left">
          </div>
        </div>
        <small class="hint">حداقل ۱۰ نویسه. بعد از تغییر رمز، بهتر است یک بار از پنل خارج و دوباره وارد شوید.</small>
        <button class="btn btn--dark" type="submit">تغییر رمز عبور</button>
      </form>
    </section>`;
  return adminLayout({ title: 'حساب من', admin, body, currentPath: '/admin/account', csrfToken, notice });
}

function auditPage({ admin, csrfToken, items }) {
  const body = `
    <section class="panel tbl-panel">
      <div class="twrap">
      <table class="tbl">
        <thead><tr><th>زمان</th><th>مدیر</th><th>اقدام</th><th>جزئیات</th><th>IP</th></tr></thead>
        <tbody>
          ${items.map((a) => `<tr>
            <td data-label="زمان">${esc(formatDateTime(a.createdAt))}</td>
            <td data-label="مدیر">${esc(a.username || '—')}</td>
            <td data-label="اقدام"><code dir="ltr">${esc(a.action)}</code></td>
            <td data-label="جزئیات">${esc(a.details || '—')}</td>
            <td data-label="IP"><code dir="ltr">${esc(a.ip || '—')}</code></td>
          </tr>`).join('') || '<tr><td colspan="5" class="empty-cell">فعالیتی ثبت نشده است.</td></tr>'}
        </tbody>
      </table>
      </div>
    </section>`;
  return adminLayout({ title: 'گزارش فعالیت‌ها', admin, body, currentPath: '/admin/audit', csrfToken });
}

function settingsPage({ admin, csrfToken, settings = {}, errors = [], notice = '' }) {
  const F = (label, name, opts = {}) => {
    const val = esc(settings[name] || '');
    const hint = opts.hint ? `<small class="hint">${opts.hint}</small>` : '';
    if (opts.textarea) {
      return `<div class="field${opts.wide ? ' field--wide' : ''}"><label for="s-${name}">${label}</label><textarea id="s-${name}" name="${name}" rows="${opts.rows || 4}" maxlength="${opts.max || 2000}" placeholder="${esc(opts.placeholder || '')}">${val}</textarea>${hint}</div>`;
    }
    return `<div class="field${opts.wide ? ' field--wide' : ''}"><label for="s-${name}">${label}</label><input id="s-${name}" name="${name}" type="text" maxlength="${opts.max || 200}" value="${val}" placeholder="${esc(opts.placeholder || '')}">${hint}</div>`;
  };
  const body = `
    ${errors.length ? `<div class="alert alert-danger" role="alert"><ul>${errors.map((e) => `<li>${esc(e)}</li>`).join('')}</ul></div>` : ''}
    <p class="muted">همهٔ عنوان‌ها و متن‌های سایت از اینجا ویرایش می‌شوند؛ با خالی گذاشتن هر فیلد، آن بخش از سایت نمایش داده نمی‌شود.</p>
    <form class="form" method="post" action="/admin/settings">
      <input type="hidden" name="_csrf" value="${esc(csrfToken)}">

      <fieldset class="group">
        <legend>عنوان و معرفی سایت</legend>
        <div class="fgrid">
          ${F('عنوان سایت *', 'siteTitle', { max: 120, wide: true, placeholder: 'مثلاً شهدای شهرستان بهاباد' })}
          ${F('زیرعنوان کنار عنوان سایت', 'siteTagline', { max: 160, placeholder: 'مثلاً آرشیو شهدای شهرستان بهاباد ـ یزد' })}
          ${F('توضیحات سایت برای گوگل', 'siteDescription', { max: 320, placeholder: 'یک یا دو جمله دربارهٔ این آرشیو بنویسید' })}
        </div>
      </fieldset>

      <fieldset class="group">
        <legend>صفحهٔ خانه</legend>
        <div class="fgrid">
          ${F('تیتر کوچک بالای عنوان اصلی', 'heroKicker', { max: 120 })}
          ${F('عنوان اصلی صفحهٔ خانه', 'heroTitle', { textarea: true, wide: true, rows: 2, max: 200, hint: 'هر خط یک سطر است؛ سطر آخر با رنگ طلایی نمایش داده می‌شود.' })}
          ${F('متن زیر عنوان اصلی', 'heroLead', { textarea: true, wide: true, rows: 4, max: 600 })}
          ${F('نقل‌قول روی بنای یادمان', 'heroQuote', { textarea: true, wide: true, rows: 3, max: 500 })}
          ${F('نویسندهٔ نقل‌قول', 'heroQuoteAuthor', { max: 120 })}
          ${F('تیتر کوچک بخش پرونده‌ها', 'featuredKicker', { max: 120 })}
          ${F('عنوان بخش پرونده‌ها', 'featuredTitle', { max: 120, placeholder: 'پرونده‌های شهدا' })}
          ${F('عنوان بخش معرفی پایین خانه', 'homeAboutTitle', { max: 160 })}
          ${F('متن بخش معرفی پایین خانه', 'homeAboutText', { textarea: true, wide: true, rows: 8, max: 20000, hint: 'برای پاراگراف جدید یک خط خالی بگذارید.' })}
        </div>
      </fieldset>

      <fieldset class="group">
        <legend>فهرست شهدا و صفحهٔ درباره</legend>
        <div class="fgrid">
          ${F('متن معرفی بالای فهرست شهدا', 'listIntro', { textarea: true, wide: true, rows: 3, max: 600 })}
          ${F('عنوان صفحهٔ درباره', 'aboutTitle', { max: 160 })}
          ${F('متن صفحهٔ درباره', 'aboutText', { textarea: true, wide: true, rows: 10, max: 20000, hint: 'برای پاراگراف جدید یک خط خالی بگذارید.' })}
        </div>
      </fieldset>

      <fieldset class="group">
        <legend>پایین صفحه (فوتر)</legend>
        <div class="fgrid">
          ${F('متن پایین صفحه', 'footerText', { textarea: true, wide: true, rows: 4, max: 2000 })}
          ${F('نقل‌قول یادمان در فوتر', 'footerQuote', { textarea: true, wide: true, rows: 2, max: 500 })}
          ${F('نویسندهٔ نقل‌قول فوتر', 'footerQuoteAuthor', { max: 120 })}
        </div>
      </fieldset>

      <div class="form-actions">
        <button class="btn btn--dark" type="submit">ذخیرهٔ تنظیمات سایت</button>
      </div>
    </form>`;
  return adminLayout({ title: 'تنظیمات سایت', admin, body, currentPath: '/admin/settings', csrfToken, notice });
}


module.exports = {
  publicLayout,
  homePage,
  martyrListPage,
  martyrDetailPage,
  aboutPage,
  notFoundPage,
  errorPage,
  loginPage,
  dashboardPage,
  martyrFormPage,
  adminMartyrsPage,
  usersPage,
  accountPage,
  auditPage,
  settingsPage,
  formatDateTime,
};
