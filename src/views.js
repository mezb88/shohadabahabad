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

const tulipSvg = `<svg class="tulip-mark" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
  <path d="M24 4c3.5 5.2 5.6 9.6 5.6 14.6 0 5.1-2.3 8.9-5.6 11-3.3-2.1-5.6-5.9-5.6-11C18.4 13.6 20.5 9.2 24 4Z" fill="#c9a45c"/>
  <path d="M11 9c4.6 2.8 8 6 9.8 10.2 1.8 4.3 1.4 9-.9 13.2-4.8-1.5-8.2-5-9.5-9.6C9.2 18.6 9.7 13.4 11 9Z" fill="#a31621"/>
  <path d="M37 9c-4.6 2.8-8 6-9.8 10.2-1.8 4.3-1.4 9 .9 13.2 4.8-1.5 8.2-5 9.5-9.6C38.8 18.6 38.3 13.4 37 9Z" fill="#a31621"/>
  <path d="M24 31v11" stroke="#7fb069" stroke-width="3" stroke-linecap="round"/>
  <path d="M24 38c-4-1-7-3.4-8.6-7 4.2.5 7.3 2.8 8.6 7Z" fill="#7fb069"/>
</svg>`;

function martyrAvatar(martyr, className = '') {
  if (martyr.imageUrl && /^https?:\/\//i.test(martyr.imageUrl)) {
    return `<img class="martyr-photo ${esc(className)}" src="${esc(martyr.imageUrl)}" alt="تصویر شهید ${esc(martyr.fullName)}" loading="lazy" referrerpolicy="no-referrer">`;
  }
  return `<div class="martyr-avatar ${esc(className)}" aria-hidden="true"><span>${esc(initials(martyr.fullName))}</span><small>شهید</small></div>`;
}

function publicLayout({ title, description, body, currentPath = '/', ogImage = '' }) {
  const siteTitle = 'شهدای شهرستان بهاباد';
  const fullTitle = title ? `${title} | ${siteTitle}` : `${siteTitle} — آرشیو زندگینامه و وصیت‌نامه شهدا`;
  const desc = description || 'آرشیو اینترنتی زندگینامه، وصیت‌نامه و یاد شهدای شهرستان بهاباد استان یزد؛ گل‌های لاله‌ای که برای اسلام و ایران جان دادند.';
  return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(fullTitle)}</title>
  <meta name="description" content="${esc(desc)}">
  <meta name="robots" content="index,follow">
  <meta name="theme-color" content="#0b3d2e">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="fa_IR">
  <meta property="og:title" content="${esc(fullTitle)}">
  <meta property="og:description" content="${esc(desc)}">
  ${ogImage ? `<meta property="og:image" content="${esc(ogImage)}">` : ''}
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="stylesheet" href="/css/style.css?v=3">
</head>
<body>
  <a class="skip-link" href="#main">پرش به محتوای اصلی</a>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="/">
        ${tulipSvg}
        <span>
          <strong>شهدای بهاباد</strong>
          <small>آرشیو شهدای شهرستان بهاباد ـ یزد</small>
        </span>
      </a>
      <button class="nav-toggle" type="button" data-nav-toggle aria-expanded="false" aria-controls="primary-nav">منوی سایت</button>
      <nav id="primary-nav" class="main-nav" aria-label="ناوبری اصلی">
        <a href="/" class="${currentPath === '/' ? 'is-active' : ''}">خانه</a>
        <a href="/martyrs" class="${currentPath.startsWith('/martyrs') ? 'is-active' : ''}">شهدا</a>
        <a href="/about" class="${currentPath === '/about' ? 'is-active' : ''}">درباره بهاباد</a>
        <a class="nav-cta" href="/admin/login">ورود مدیر</a>
      </nav>
    </div>
  </header>
  <main id="main">
    ${body}
  </main>
  <footer class="site-footer">
    <div class="container footer-grid">
      <div>
        <div class="brand brand-footer">${tulipSvg}<span><strong>شهدای شهرستان بهاباد</strong><small>به یاد گل‌های لاله‌ای که رفتند تا بمانیم</small></span></div>
        <p>این آرشیو با هدف زنده نگه داشتن یاد و نام شهدای شهرستان بهاباد استان یزد ساخته شده است. اطلاعات اولیه از منابع محلی منتشرشده گردآوری شده و در حال تکمیل با اسناد خانواده‌ها و بنیاد شهید است.</p>
      </div>
      <nav aria-label="پیوندهای پایین صفحه">
        <strong>دسترسی سریع</strong>
        <a href="/">خانه</a>
        <a href="/martyrs">فهرست شهدا</a>
        <a href="/about">درباره بهاباد</a>
        <a href="/admin/login">پنل مدیریت</a>
      </nav>
      <div>
        <strong>یادمان</strong>
        <p>«شهادت، رسیدن به لقاءالله است.»<br><span>طلبه شهید محمدمهدی جلیلی</span></p>
      </div>
    </div>
    <div class="container footer-bottom">
      <span>© <span data-fa-year>${esc(currentPersianYear())}</span> ـ آرشیو شهدای شهرستان بهاباد یزد</span>
      <span>ساخته‌شده با احترام به یاد شهدا</span>
    </div>
  </footer>
  <script src="/js/main.js?v=3" defer></script>
</body>
</html>`;
}

function martyrCard(martyr) {
  return `<article class="martyr-card">
    <a class="card-link" href="/martyrs/${esc(encodeURIComponent(martyr.slug))}" aria-label="مشاهده پروفایل شهید ${esc(martyr.fullName)}">
      <div class="card-media">${martyrAvatar(martyr)}${martyr.operation ? `<span class="op-badge">${esc(martyr.operation)}</span>` : ''}</div>
      <div class="card-body">
        <h3>شهید ${esc(martyr.fullName)}</h3>
        <p class="card-meta">${esc([martyr.role, martyr.birthPlace ? `اهل ${martyr.birthPlace}` : ''].filter(Boolean).join(' ـ '))}</p>
        <p class="card-date">شهادت: ${esc(martyr.martyrdomDate || '—')}${martyr.martyrdomPlace ? ` ـ ${esc(martyr.martyrdomPlace)}` : ''}</p>
        <span class="read-more">مشاهده زندگینامه و وصیت‌نامه ←</span>
      </div>
    </a>
  </article>`;
}

function homePage({ featured, totalRecords, operations }) {
  const body = `
  <section class="hero">
    <div class="container hero-inner">
      <div class="hero-copy">
        <p class="eyebrow">به یاد بیش از یکصد شهید شهرستان بهاباد</p>
        <h1>گل‌های لاله‌ای که رفتند<br>تا ما بمانیم</h1>
        <p class="hero-lead">آرشیو زندگینامه، وصیت‌نامه و خاطرات شهدای شهرستان بهاباد در استان یزد؛ از طلبه و دانش‌آموزی که در جبهه ماندگار شدند تا جهادگرانی که راه را نشان دادند.</p>
        <form class="hero-search" action="/martyrs" method="get" role="search">
          <label class="sr-only" for="home-q">جستجوی نام شهید</label>
          <input id="home-q" name="q" type="search" placeholder="نام شهید، عملیات یا منطقه را جستجو کنید…" autocomplete="off">
          <button type="submit">جستجو</button>
        </form>
        <div class="hero-stats" aria-label="آمار آرشیو">
          <div><strong>۱۱۰+</strong><span>شهید شهرستان به روایت منابع محلی</span></div>
          <div><strong>${esc(new Intl.NumberFormat('fa-IR').format(totalRecords))}</strong><span>پرونده منتشرشده در این آرشیو</span></div>
          <div><strong>۲۰۰</strong><span>کیلومتری جنوب‌شرقی شهر یزد</span></div>
        </div>
      </div>
      <div class="hero-art" aria-hidden="true">
        <div class="tulip-field">${tulipSvg}${tulipSvg}${tulipSvg}</div>
        <blockquote>
          <p>«شهادت عبارت است از تعیین ملاک و میزان و الگو برای زندگی؛ شهادت رسیدن به لقاءالله است.»</p>
          <cite>طلبه شهید محمدمهدی جلیلی ـ بهاباد</cite>
        </blockquote>
      </div>
    </div>
  </section>

  <section class="section container">
    <div class="section-head">
      <div>
        <p class="section-kicker">از میان پرونده‌های آرشیو</p>
        <h2>ستارگان آسمان بهاباد</h2>
      </div>
      <a class="btn btn-outline" href="/martyrs">مشاهده همه شهدا</a>
    </div>
    <div class="cards-grid">${featured.map(martyrCard).join('') || '<p class="empty-note">هنوز پرونده‌ای منتشر نشده است.</p>'}</div>
  </section>

  ${operations && operations.length ? `<section class="container ops-strip" aria-label="عملیات‌ها">
    <h2>عملیات‌ها</h2>
    <div class="chip-row">${operations.map((op) => `<a class="chip" href="/martyrs?operation=${esc(encodeURIComponent(op))}">${esc(op)}</a>`).join('')}</div>
  </section>` : ''}

  <section class="about-strip">
    <div class="container about-strip-inner">
      <div>
        <p class="section-kicker light">زادگاه عالمان و شهیدان</p>
        <h2>بهاباد؛ شهر ملا عبدالله و لاله‌ها</h2>
        <p>بهاباد در دویست کیلومتری جنوب‌شرقی یزد قرار دارد و زادگاه ملاعبدالله بهابادی یزدی، صاحب «حاشیه ملاعبدالله» در منطق است؛ کتابی که نسل‌ها در حوزه‌ها خوانده‌اند. این شهرستان در سال‌های دفاع مقدس نیز بیش از یکصد و ده شهید تقدیم اسلام و ایران کرده است.</p>
        <a class="btn btn-gold" href="/about">بیشتر درباره بهاباد بدانید</a>
      </div>
      <div class="about-card">
        <h3>این آرشیو برای چیست؟</h3>
        <ul>
          <li>ثبت زندگینامه و وصیت‌نامه شهدای شهرستان</li>
          <li>قابل جستجو شدن نام هر شهید در گوگل</li>
          <li>تکمیل تدریجی با عکس و اسناد خانواده‌ها</li>
        </ul>
      </div>
    </div>
  </section>`;
  return publicLayout({ title: '', body, currentPath: '/' });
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

function martyrListPage({ items, total, q, operation, role, operations, roles, page, totalPages }) {
  const body = `
  <section class="page-hero">
    <div class="container">
      <p class="section-kicker">آرشیو شهدا</p>
      <h1>شهدای شهرستان بهاباد</h1>
      <p>نام شهید مورد نظر را جستجو کنید یا بر اساس عملیات و سمت فیلتر کنید. روی هر کارت، زندگینامه و وصیت‌نامه شهید را بخوانید.</p>
    </div>
  </section>
  <section class="container section-tight">
    <form class="filters-card" action="/martyrs" method="get" role="search">
      <div class="filter-field grow">
        <label for="f-q">جستجو</label>
        <input id="f-q" name="q" type="search" value="${esc(q)}" placeholder="نام شهید، نام پدر، محل تولد…">
      </div>
      <div class="filter-field">
        <label for="f-op">عملیات</label>
        <select id="f-op" name="operation">
          <option value="">همه عملیات‌ها</option>
          ${operations.map((op) => `<option value="${esc(op)}" ${operation === op ? 'selected' : ''}>${esc(op)}</option>`).join('')}
        </select>
      </div>
      <div class="filter-field">
        <label for="f-role">سمت</label>
        <select id="f-role" name="role">
          <option value="">همه سمت‌ها</option>
          ${roles.map((r) => `<option value="${esc(r)}" ${role === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}
        </select>
      </div>
      <button class="btn btn-primary" type="submit">جستجو و فیلتر</button>
      ${(q || operation || role) ? '<a class="btn btn-ghost" href="/martyrs">حذف فیلترها</a>' : ''}
    </form>

    <p class="results-count">${esc(new Intl.NumberFormat('fa-IR').format(total))} پرونده پیدا شد</p>
    <div class="cards-grid">
      ${items.map(martyrCard).join('') || '<div class="empty-state"><h3>شهیدی پیدا نشد</h3><p>عبارت دیگری را امتحان کنید یا فیلترها را حذف کنید.</p></div>'}
    </div>

    ${totalPages > 1 ? `<nav class="pagination" aria-label="صفحه‌بندی">
      ${page > 1 ? `<a href="${esc(pageUrl(page - 1, { q, operation, role }))}">← صفحه قبل</a>` : '<span class="disabled">← صفحه قبل</span>'}
      <span>صفحه ${esc(new Intl.NumberFormat('fa-IR').format(page))} از ${esc(new Intl.NumberFormat('fa-IR').format(totalPages))}</span>
      ${page < totalPages ? `<a href="${esc(pageUrl(page + 1, { q, operation, role }))}">صفحه بعد →</a>` : '<span class="disabled">صفحه بعد →</span>'}
    </nav>` : ''}
  </section>`;
  return publicLayout({ title: 'فهرست شهدا', description: 'فهرست شهدای شهرستان بهاباد استان یزد همراه با زندگینامه و وصیت‌نامه.', body, currentPath: '/martyrs' });
}

function factItem(label, value) {
  if (!value) return '';
  return `<div class="fact"><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`;
}

function martyrDetailPage({ martyr, related }) {
  const facts = [
    factItem('نام پدر', martyr.fatherName),
    factItem('تاریخ تولد', martyr.birthDate),
    factItem('محل تولد', martyr.birthPlace),
    factItem('تاریخ شهادت', martyr.martyrdomDate),
    factItem('محل شهادت', martyr.martyrdomPlace),
    factItem('عملیات', martyr.operation),
    factItem('سمت / نقش', martyr.role),
  ].join('');
  const description = `${martyr.biography || 'زندگینامه شهید ' + martyr.fullName + ' از شهدای شهرستان بهاباد یزد.'}`.replace(/\s+/g, ' ').slice(0, 160);
  const body = `
  <section class="martyr-hero">
    <div class="container">
      <nav class="breadcrumb" aria-label="مسیر صفحه">
        <a href="/">خانه</a><span>/</span><a href="/martyrs">شهدا</a><span>/</span><span>شهید ${esc(martyr.fullName)}</span>
      </nav>
      <div class="martyr-hero-card">
        ${martyrAvatar(martyr, 'hero')}
        <div>
          ${martyr.operation ? `<span class="op-badge light">${esc(martyr.operation)}</span>` : ''}
          <h1>شهید ${esc(martyr.fullName)}</h1>
          <p class="martyr-subtitle">${esc([martyr.role, martyr.birthPlace, martyr.martyrdomPlace].filter(Boolean).join(' ـ '))}</p>
          <p>زندگینامه، وصیت‌نامه و یاد شهید ${esc(martyr.fullName)} از شهدای شهرستان بهاباد استان یزد.</p>
          <div class="hero-actions">
            <button class="btn btn-gold" type="button" data-copy-link>کپی لینک این صفحه</button>
            <a class="btn btn-outline-light" href="/martyrs">بازگشت به فهرست شهدا</a>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="container martyr-content">
    ${facts ? `<aside class="facts-card" aria-label="مشخصات شهید"><h2>مشخصات شهید</h2><dl>${facts}</dl></aside>` : ''}
    <div class="martyr-text">
      ${martyr.biography ? `<section class="text-card"><h2>زندگینامه</h2>${paragraphs(martyr.biography)}</section>` : ''}
      ${martyr.testament ? `<section class="text-card testament-card"><p class="section-kicker">وصیت‌نامه</p><h2>وصیت‌نامه شهید ${esc(martyr.fullName)}</h2>${paragraphs(martyr.testament)}</section>` : ''}
    </div>
  </section>

  ${related && related.length ? `<section class="container section-tight">
    <div class="section-head"><div><p class="section-kicker">یاد یاران</p><h2>دیگر شهدای آرشیو</h2></div></div>
    <div class="cards-grid">${related.map(martyrCard).join('')}</div>
  </section>` : ''}`;
  return publicLayout({
    title: `شهید ${martyr.fullName}`,
    description,
    body,
    currentPath: '/martyrs',
    ogImage: /^https?:\/\//i.test(martyr.imageUrl || '') ? martyr.imageUrl : '',
  });
}

function aboutPage() {
  const body = `
  <section class="page-hero">
    <div class="container">
      <p class="section-kicker">درباره بهاباد</p>
      <h1>بهاباد؛ سرزمین عالمان و شهیدان</h1>
      <p>شهرستان بهاباد در فاصله ۲۰۰ کیلومتری جنوب‌شرقی شهر یزد قرار دارد و در سال‌های دفاع مقدس بیش از یکصد و ده شهید تقدیم انقلاب اسلامی کرده است.</p>
    </div>
  </section>
  <section class="container about-content">
    <article class="text-card">
      <h2>ملا عبدالله بهابادی</h2>
      <p>ملاعبدالله بن شهاب‌الدین حسین بهابادی یزدی، معروف به ملاعبدالله صاحب حاشیه (درگذشته در قرن دهم هجری)، از عالمان برجسته شیعه و زاده بهاباد است. «حاشیه ملاعبدالله» او بر منطق، از کتاب‌های مشهور حوزه‌های علمیه است و طلبه شهید محمدمهدی جلیلی همین کتاب را در یک ماه به پایان رساند.</p>
      <p>مزار ملاعبدالله بهابادی در بهاباد زیارتگاه مردم منطقه است و قرآن خطی منسوب به او، مشهور به «قرآن ملاعبدالله»، از یادگارهای این خاندان علمی به شمار می‌رود.</p>
    </article>
    <article class="text-card">
      <h2>هدف این آرشیو</h2>
      <p>این تارنما برای زنده نگه داشتن نام و یاد شهدای شهرستان بهاباد ساخته شده است: ثبت زندگینامه، وصیت‌نامه، عملیات و خاطرات هر شهید، به‌صورت جداگانه و قابل جستجو در گوگل؛ تا نسل امروز و فرزندان شهدا بتوانند به‌راحتی به سیره آنان دسترسی پیدا کنند.</p>
      <p>پرونده‌های اولیه این آرشیو از منابع محلی منتشرشده گردآوری شده‌اند و به‌تدریج با عکس، سند و خاطرات ارسالی خانواده‌های معظم شهدا و بنیاد شهید شهرستان تکمیل می‌شوند. اگر اطلاعات یا عکسی از شهیدی دارید که در این آرشیو نیست یا نیاز به اصلاح دارد، از طریق مدیر سایت پیگیری کنید تا پس از بررسی منتشر شود.</p>
    </article>
    <article class="text-card">
      <h2>منابع اولیه</h2>
      <ul class="source-list">
        <li><a href="https://oroojbahabad.blogfa.com/" target="_blank" rel="noopener noreferrer">وبلاگ یادمان شهدای شهرستان بهاباد (عروج بهاباد)</a></li>
        <li><a href="https://defapress.ir/fa/news/577969/" target="_blank" rel="noopener noreferrer">خبرگزاری دفاع مقدس ـ روزشمار دفاع مقدس</a></li>
        <li><a href="https://www.yazdinews.ir/12788/" target="_blank" rel="noopener noreferrer">یزدی‌نیوز ـ یادواره شهدای بهاباد</a></li>
      </ul>
      <p class="muted">توجه: برای انتشار رسمی و استناد نهایی، مشخصات هر شهید باید با پرونده بنیاد شهید و امور ایثارگران شهرستان بهاباد تطبیق داده شود.</p>
    </article>
  </section>`;
  return publicLayout({ title: 'درباره بهاباد و این آرشیو', description: 'درباره شهرستان بهاباد یزد، ملاعبدالله بهابادی و هدف آرشیو شهدای بهاباد.', body, currentPath: '/about' });
}

function notFoundPage() {
  const body = `<section class="container empty-page">
    <div class="empty-icon">۴۰۴</div>
    <h1>این صفحه پیدا نشد</h1>
    <p>ممکن است لینک تغییر کرده باشد یا پرونده شهید هنوز منتشر نشده باشد.</p>
    <a class="btn btn-primary" href="/martyrs">مشاهده فهرست شهدا</a>
  </section>`;
  return publicLayout({ title: 'صفحه پیدا نشد', description: 'صفحه مورد نظر یافت نشد.', body, currentPath: '/' });
}

function errorPage() {
  const body = `<section class="container empty-page">
    <h1>خطایی رخ داد</h1>
    <p>لطفاً چند دقیقه دیگر دوباره تلاش کنید.</p>
    <a class="btn btn-primary" href="/">بازگشت به خانه</a>
  </section>`;
  return publicLayout({ title: 'خطای سرور', description: 'خطایی رخ داد.', body, currentPath: '/' });
}

function loginPage({ csrfToken, error = '', next = '/admin' }) {
  const body = `<section class="login-section">
    <div class="login-card">
      ${tulipSvg}
      <h1>ورود به پنل مدیریت</h1>
      <p>آرشیو شهدای شهرستان بهاباد</p>
      ${error ? `<div class="alert alert-danger" role="alert">${esc(error)}</div>` : ''}
      <form method="post" action="/admin/login" autocomplete="on">
        <input type="hidden" name="_csrf" value="${esc(csrfToken)}">
        <input type="hidden" name="next" value="${esc(next)}">
        <label for="username">نام کاربری</label>
        <input id="username" name="username" type="text" required autocomplete="username" dir="ltr" style="text-align:left">
        <label for="password">رمز عبور</label>
        <input id="password" name="password" type="password" required autocomplete="current-password" dir="ltr" style="text-align:left">
        <button class="btn btn-primary btn-block" type="submit">ورود امن</button>
      </form>
      <a class="back-link" href="/">بازگشت به سایت</a>
    </div>
  </section>`;
  return publicLayout({ title: 'ورود مدیر', description: 'ورود مدیران آرشیو شهدای بهاباد.', body, currentPath: '/admin/login' });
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
  <link rel="stylesheet" href="/css/style.css?v=3">
</head>
<body class="admin-body">
  <div class="admin-shell">
    <aside class="admin-sidebar">
      <a class="admin-brand" href="/admin">${tulipSvg}<span><strong>پنل مدیریت</strong><small>آرشیو شهدای بهاباد</small></span></a>
      <nav class="admin-nav" aria-label="منوی پنل مدیریت">
        <a href="/admin" class="${currentPath === '/admin' ? 'is-active' : ''}">داشبورد</a>
        <a href="/admin/martyrs" class="${currentPath.startsWith('/admin/martyrs') ? 'is-active' : ''}">پرونده‌های شهدا</a>
        <a href="/admin/martyrs/new" class="${currentPath === '/admin/martyrs/new' ? 'is-active' : ''}">افزودن شهید جدید</a>
        <a href="/admin/users" class="${currentPath.startsWith('/admin/users') ? 'is-active' : ''}">مدیران سایت</a>
        <a href="/admin/account" class="${currentPath.startsWith('/admin/account') ? 'is-active' : ''}">حساب من</a>
        <a href="/admin/audit" class="${currentPath.startsWith('/admin/audit') ? 'is-active' : ''}">گزارش فعالیت‌ها</a>
        <a href="/" target="_blank" rel="noopener">مشاهده سایت ↗</a>
      </nav>
      <div class="admin-userbox">
        <span>مدیر واردشده</span>
        <strong>${esc(admin.displayName || admin.username)}</strong>
        <small dir="ltr">${esc(admin.username)}</small>
        <form method="post" action="/admin/logout">
          <input type="hidden" name="_csrf" value="${esc(csrfToken)}">
          <button class="btn btn-danger-soft btn-block" type="submit">خروج از پنل</button>
        </form>
      </div>
    </aside>
    <main class="admin-main" id="main">
      <a class="skip-link" href="#main">پرش به محتوای اصلی</a>
      <h1 class="admin-title">${esc(title)}</h1>
      ${notice ? `<div class="alert alert-success" role="status">${esc(notice)}</div>` : ''}
      ${body}
      <footer class="admin-footer">آرشیو شهدای شهرستان بهاباد ـ ${year}</footer>
    </main>
  </div>
  <script src="/js/main.js?v=3" defer></script>
</body>
</html>`;
}

function dashboardPage({ admin, csrfToken, stats, modeLabel, dbWarning, recentMartyrs, recentAudit, notice }) {
  const body = `
    ${dbWarning ? `<div class="alert alert-warning"><strong>هشدار دیتابیس:</strong> ${esc(dbWarning)}</div>` : ''}
    <section class="stat-grid" aria-label="آمار کلی">
      <div class="stat-card"><span>کل پرونده‌های شهدا</span><strong>${esc(new Intl.NumberFormat('fa-IR').format(stats.totalMartyrs))}</strong></div>
      <div class="stat-card"><span>منتشرشده در سایت</span><strong>${esc(new Intl.NumberFormat('fa-IR').format(stats.publishedMartyrs))}</strong></div>
      <div class="stat-card"><span>مدیران پنل</span><strong>${esc(new Intl.NumberFormat('fa-IR').format(stats.totalUsers))}</strong></div>
      <div class="stat-card"><span>وضعیت دیتابیس</span><strong class="stat-small">${esc(modeLabel)}</strong></div>
    </section>

    <section class="admin-panel">
      <div class="panel-head"><h2>دسترسی سریع</h2></div>
      <div class="quick-actions">
        <a class="btn btn-primary" href="/admin/martyrs/new">افزودن شهید جدید</a>
        <a class="btn btn-outline" href="/admin/martyrs">مدیریت پرونده‌ها</a>
        <a class="btn btn-outline" href="/admin/export.json">خروجی JSON از داده‌ها</a>
        <a class="btn btn-outline" href="/admin/export.csv">خروجی Excel/CSV</a>
      </div>
    </section>

    <div class="admin-two-col">
      <section class="admin-panel">
        <div class="panel-head"><h2>آخرین پرونده‌ها</h2><a href="/admin/martyrs">همه پرونده‌ها</a></div>
        ${recentMartyrs.length ? `<ul class="simple-list">${recentMartyrs.map((m) => `<li><span>شهید ${esc(m.fullName)}</span><small>${m.isPublished ? 'منتشرشده' : 'پیش‌نویس'}</small></li>`).join('')}</ul>` : '<p class="muted">هنوز پرونده‌ای ثبت نشده است.</p>'}
      </section>
      <section class="admin-panel">
        <div class="panel-head"><h2>آخرین فعالیت‌ها</h2><a href="/admin/audit">گزارش کامل</a></div>
        ${recentAudit.length ? `<ul class="simple-list">${recentAudit.map((a) => `<li><span>${esc(a.action)}</span><small>${esc(formatDateTime(a.createdAt))}</small></li>`).join('')}</ul>` : '<p class="muted">فعالیتی ثبت نشده است.</p>'}
      </section>
    </div>`;
  return adminLayout({ title: 'داشبورد', admin, body, currentPath: '/admin', csrfToken, notice });
}

function martyrFormFields({ martyr = {}, errors = [] }) {
  const v = (field) => esc(martyr[field] ?? '');
  return `
  ${errors.length ? `<div class="alert alert-danger" role="alert"><strong>لطفاً خطاهای زیر را اصلاح کنید:</strong><ul>${errors.map((e) => `<li>${esc(e)}</li>`).join('')}</ul></div>` : ''}
  <fieldset>
    <legend>اطلاعات هویتی</legend>
    <div class="form-grid">
      <div class="field field-wide">
        <label for="fullName">نام و نام خانوادگی شهید *</label>
        <input id="fullName" name="fullName" type="text" required maxlength="120" value="${v('fullName')}" placeholder="مثلاً محمدمهدی جلیلی">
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
        <input id="birthDate" name="birthDate" type="text" maxlength="30" value="${v('birthDate')}" placeholder="۱۳۴۶ یا ۱۳۴۶/۰۲/۱۰">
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
        <small class="hint">عکس را روی هاست عکس بگذارید و لینکش را اینجا بیاورید؛ اگر خالی باشد، کاشی نام شهید نمایش داده می‌شود.</small>
      </div>
    </div>
  </fieldset>

  <fieldset>
    <legend>شهادت</legend>
    <div class="form-grid">
      <div class="field">
        <label for="martyrdomDate">تاریخ شهادت</label>
        <input id="martyrdomDate" name="martyrdomDate" type="text" maxlength="30" value="${v('martyrdomDate')}" placeholder="۱۳۶۵/۱۰/۱۸">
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

  <fieldset>
    <legend>متن‌ها</legend>
    <div class="field">
      <label for="biography">زندگینامه</label>
      <textarea id="biography" name="biography" rows="10" maxlength="20000" placeholder="زندگینامه شهید را اینجا بنویسید؛ برای پاراگراف جدید یک خط خالی بگذارید.">${esc(martyr.biography || '')}</textarea>
    </div>
    <div class="field">
      <label for="testament">وصیت‌نامه</label>
      <textarea id="testament" name="testament" rows="12" maxlength="20000" placeholder="متن وصیت‌نامه شهید را اینجا بنویسید.">${esc(martyr.testament || '')}</textarea>
    </div>
  </fieldset>

  <fieldset>
    <legend>انتشار</legend>
    <div class="form-grid">
      <div class="field">
        <label for="sortOrder">ترتیب نمایش</label>
        <input id="sortOrder" name="sortOrder" type="number" min="0" max="9999" value="${esc(martyr.sortOrder ?? 0)}">
        <small class="hint">عدد کمتر، زودتر در فهرست نمایش داده می‌شود.</small>
      </div>
      <label class="check-field">
        <input type="checkbox" name="isPublished" ${martyr.isPublished === false ? '' : 'checked'}>
        <span>منتشر شود (در سایت عمومی و گوگل دیده شود)</span>
      </label>
    </div>
  </fieldset>`;
}

function martyrFormPage({ admin, csrfToken, martyr = {}, errors = [], isEdit = false, notice = '' }) {
  const action = isEdit ? `/admin/martyrs/${esc(martyr.id)}` : '/admin/martyrs';
  const body = `
    <form class="admin-form" method="post" action="${action}">
      <input type="hidden" name="_csrf" value="${esc(csrfToken)}">
      ${martyrFormFields({ martyr, errors })}
      <div class="form-actions">
        <button class="btn btn-primary" type="submit">${isEdit ? 'ذخیره تغییرات' : 'ثبت پرونده شهید'}</button>
        <a class="btn btn-ghost" href="/admin/martyrs">انصراف</a>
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
        <button class="btn btn-primary" type="submit">جستجو</button>
        ${q ? '<a class="btn btn-ghost" href="/admin/martyrs">حذف جستجو</a>' : ''}
      </form>
      <a class="btn btn-gold" href="/admin/martyrs/new">+ افزودن شهید جدید</a>
    </div>
    <p class="muted">${esc(new Intl.NumberFormat('fa-IR').format(total))} پرونده</p>
    <section class="admin-panel table-panel">
      <div class="table-wrap">
      <table class="admin-table">
        <thead><tr><th>شهید</th><th>عملیات / سمت</th><th>تاریخ شهادت</th><th>وضعیت</th><th>عملیات</th></tr></thead>
        <tbody>
          ${items.map((m) => `<tr>
            <td><strong>شهید ${esc(m.fullName)}</strong><small dir="ltr">${esc(m.slug)}</small></td>
            <td>${esc([m.operation, m.role].filter(Boolean).join(' ـ ') || '—')}</td>
            <td>${esc(m.martyrdomDate || '—')}</td>
            <td><span class="badge ${m.isPublished ? 'badge-ok' : 'badge-draft'}">${m.isPublished ? 'منتشرشده' : 'پیش‌نویس'}</span></td>
            <td class="row-actions">
              <a class="btn btn-small btn-outline" href="/admin/martyrs/${esc(m.id)}/edit">ویرایش</a>
              ${m.isPublished ? `<a class="btn btn-small btn-ghost" href="/martyrs/${esc(encodeURIComponent(m.slug))}" target="_blank" rel="noopener">مشاهده</a>` : ''}
              <form method="post" action="/admin/martyrs/${esc(m.id)}/delete" data-confirm="این پرونده شهید حذف شود؟ این کار قابل برگشت نیست.">
                <input type="hidden" name="_csrf" value="${esc(csrfToken)}">
                <button class="btn btn-small btn-danger-soft" type="submit">حذف</button>
              </form>
            </td>
          </tr>`).join('') || '<tr><td colspan="5" class="empty-cell">پرونده‌ای پیدا نشد.</td></tr>'}
        </tbody>
      </table>
      </div>
      ${totalPages > 1 ? `<nav class="pagination admin-pagination" aria-label="صفحه‌بندی مدیران">
        ${page > 1 ? `<a href="/admin/martyrs?page=${esc(page - 1)}${q ? `&q=${esc(encodeURIComponent(q))}` : ''}">← قبلی</a>` : ''}
        <span>صفحه ${esc(new Intl.NumberFormat('fa-IR').format(page))} از ${esc(new Intl.NumberFormat('fa-IR').format(totalPages))}</span>
        ${page < totalPages ? `<a href="/admin/martyrs?page=${esc(page + 1)}${q ? `&q=${esc(encodeURIComponent(q))}` : ''}">بعدی →</a>` : ''}
      </nav>` : ''}
    </section>`;
  return adminLayout({ title: 'پرونده‌های شهدا', admin, body, currentPath: '/admin/martyrs', csrfToken, notice });
}

function usersPage({ admin, csrfToken, users, errors = [], old = {}, notice = '' }) {
  const body = `
    ${errors.length ? `<div class="alert alert-danger" role="alert"><ul>${errors.map((e) => `<li>${esc(e)}</li>`).join('')}</ul></div>` : ''}
    <section class="admin-panel">
      <div class="panel-head"><h2>افزودن مدیر جدید</h2></div>
      <form method="post" action="/admin/users" class="admin-form compact-form">
        <input type="hidden" name="_csrf" value="${esc(csrfToken)}">
        <div class="form-grid">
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
        <button class="btn btn-primary" type="submit">ساخت مدیر</button>
      </form>
    </section>

    <section class="admin-panel table-panel">
      <div class="panel-head"><h2>مدیران فعلی</h2></div>
      <div class="table-wrap">
      <table class="admin-table">
        <thead><tr><th>مدیر</th><th>آخرین ورود</th><th>وضعیت</th><th>عملیات</th></tr></thead>
        <tbody>
          ${users.map((u) => {
            const isSelf = u.id === admin.id;
            return `<tr>
              <td><strong>${esc(u.displayName || u.username)}</strong><small dir="ltr">${esc(u.username)}${isSelf ? ' (شما)' : ''}</small></td>
              <td>${esc(u.lastLoginAt ? formatDateTime(u.lastLoginAt) : '—')}</td>
              <td><span class="badge ${u.isActive ? 'badge-ok' : 'badge-draft'}">${u.isActive ? 'فعال' : 'غیرفعال'}</span></td>
              <td>
                <div class="row-actions">
                  <details class="inline-details">
                    <summary class="btn btn-small btn-outline">تغییر رمز</summary>
                    <form method="post" action="/admin/users/${esc(u.id)}/password" class="inline-form">
                      <input type="hidden" name="_csrf" value="${esc(csrfToken)}">
                      ${isSelf ? '<input type="password" name="currentPassword" required minlength="10" placeholder="رمز فعلی" autocomplete="current-password" dir="ltr">' : ''}
                      <input type="password" name="password" required minlength="10" placeholder="رمز جدید" autocomplete="new-password" dir="ltr">
                      <input type="password" name="confirmPassword" required minlength="10" placeholder="تکرار رمز" autocomplete="new-password" dir="ltr">
                      <button class="btn btn-small btn-primary" type="submit">ثبت رمز</button>
                    </form>
                  </details>
                  <form method="post" action="/admin/users/${esc(u.id)}/toggle-active" data-confirm="${u.isActive ? 'این مدیر غیرفعال شود؟' : 'این مدیر فعال شود؟'}">
                    <input type="hidden" name="_csrf" value="${esc(csrfToken)}">
                    <button class="btn btn-small btn-ghost" type="submit" ${isSelf ? 'disabled title="نمی‌توانید حساب خودتان را غیرفعال کنید"' : ''}>${u.isActive ? 'غیرفعال‌کردن' : 'فعال‌کردن'}</button>
                  </form>
                  <form method="post" action="/admin/users/${esc(u.id)}/delete" data-confirm="این مدیر حذف شود؟">
                    <input type="hidden" name="_csrf" value="${esc(csrfToken)}">
                    <button class="btn btn-small btn-danger-soft" type="submit" ${isSelf ? 'disabled title="نمی‌توانید خودتان را حذف کنید"' : ''}>حذف</button>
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
    <section class="admin-panel">
      <div class="panel-head"><h2>مشخصات حساب</h2></div>
      <p>نام کاربری: <code dir="ltr">${esc(admin.username)}</code></p>
      <form method="post" action="/admin/account/profile" class="admin-form compact-form">
        <input type="hidden" name="_csrf" value="${esc(csrfToken)}">
        <div class="field">
          <label for="displayName">نام نمایشی</label>
          <input id="displayName" name="displayName" type="text" required maxlength="80" value="${esc(admin.displayName || '')}">
        </div>
        <button class="btn btn-primary" type="submit">ذخیره نام نمایشی</button>
      </form>
    </section>
    <section class="admin-panel">
      <div class="panel-head"><h2>تغییر رمز عبور</h2></div>
      <form method="post" action="/admin/account/password" class="admin-form compact-form">
        <input type="hidden" name="_csrf" value="${esc(csrfToken)}">
        <div class="form-grid">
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
        <button class="btn btn-primary" type="submit">تغییر رمز عبور</button>
      </form>
    </section>`;
  return adminLayout({ title: 'حساب من', admin, body, currentPath: '/admin/account', csrfToken, notice });
}

function auditPage({ admin, csrfToken, items }) {
  const body = `
    <section class="admin-panel table-panel">
      <div class="table-wrap">
      <table class="admin-table">
        <thead><tr><th>زمان</th><th>مدیر</th><th>اقدام</th><th>جزئیات</th><th>IP</th></tr></thead>
        <tbody>
          ${items.map((a) => `<tr>
            <td>${esc(formatDateTime(a.createdAt))}</td>
            <td>${esc(a.username || '—')}</td>
            <td><code dir="ltr">${esc(a.action)}</code></td>
            <td>${esc(a.details || '—')}</td>
            <td><code dir="ltr">${esc(a.ip || '—')}</code></td>
          </tr>`).join('') || '<tr><td colspan="5" class="empty-cell">فعالیتی ثبت نشده است.</td></tr>'}
        </tbody>
      </table>
      </div>
    </section>`;
  return adminLayout({ title: 'گزارش فعالیت‌ها', admin, body, currentPath: '/admin/audit', csrfToken });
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
  formatDateTime,
};
