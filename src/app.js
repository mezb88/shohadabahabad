const path = require('path');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const config = require('./config');
const store = require('./store');
const views = require('./views');
const {
  escapeHtml,
  safeEqualString,
  hashPassword,
  verifyPassword,
  randomToken,
  signSession,
  verifySession,
  parseCookies,
  setCookie,
  clearCookie,
  makeSlugCandidate,
  validateHttpUrl,
} = require('./security');

const SESSION_COOKIE = 'admin_session';
const CSRF_COOKIE = 'csrf_token';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 8;

const NOTICES = {
  created: 'پرونده شهید با موفقیت ثبت شد.',
  updated: 'تغییرات پرونده ذخیره شد.',
  deleted: 'پرونده شهید حذف شد.',
  logout: 'با موفقیت از پنل خارج شدید.',
  userCreated: 'مدیر جدید ساخته شد.',
  userDeleted: 'مدیر حذف شد.',
  userActive: 'مدیر فعال شد.',
  userInactive: 'مدیر غیرفعال شد.',
  passwordChanged: 'رمز عبور با موفقیت تغییر کرد.',
  profileUpdated: 'نام نمایشی به‌روزرسانی شد.',
  settingsSaved: 'تنظیمات و متن‌های سایت ذخیره شد.',
};

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

function isSecureRequest(req) {
  return config.isProduction || req.secure;
}

function escXml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function noticeFromQuery(req) {
  const code = String(req.query.notice || '');
  return NOTICES[code] || '';
}

function validateNext(value) {
  const next = String(value || '').trim();
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\') || next.length > 250) return '/admin';
  return next;
}

function csvCell(value) {
  const text = String(value ?? '');
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

// ---------- Login rate limiting (single-instance in-memory) ----------
const loginAttempts = new Map();
function loginKey(req, username) {
  return `${req.ip || 'unknown'}|${String(username || '').trim().toLowerCase()}`;
}
function isLoginLocked(key) {
  const entry = loginAttempts.get(key);
  if (!entry) return false;
  const now = Date.now();
  if (entry.lockUntil && entry.lockUntil > now) return true;
  if (entry.resetAt && entry.resetAt < now) loginAttempts.delete(key);
  return false;
}
function recordLoginFailure(key) {
  const now = Date.now();
  const entry = loginAttempts.get(key) || { count: 0, resetAt: now + 15 * 60 * 1000, lockUntil: 0 };
  entry.count += 1;
  if (entry.count >= 5) entry.lockUntil = now + 15 * 60 * 1000;
  loginAttempts.set(key, entry);
}

// ---------- Martyr form parsing / validation ----------
function field(body, name, maxLength) {
  const value = String(body[name] ?? '').trim();
  return value.slice(0, maxLength);
}

async function parseMartyrForm(body, { existingId = null, uploadedImage = null, removeImage = false, uploadedTestament = null, removeTestamentFile = false } = {}) {
  const errors = [];
  const fullName = field(body, 'fullName', 120);
  if (fullName.length < 2) errors.push('نام و نام خانوادگی شهید را کامل بنویسید.');

  let slug = field(body, 'slug', 100).toLowerCase();
  const slugProvided = slug.length > 0;
  if (slugProvided && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    errors.push('نشانی اینترنتی فقط می‌تواند شامل حروف انگلیسی کوچک، عدد و خط تیره باشد.');
  } else if (slugProvided) {
    const existing = await store.getMartyrBySlug(slug);
    if (existing && existing.id !== existingId) {
      errors.push('این نشانی اینترنتی قبلاً برای شهید دیگری استفاده شده است.');
    }
  } else if (fullName.length >= 2) {
    slug = makeSlugCandidate(fullName);
    for (let i = 0; i < 5; i += 1) {
      const existing = await store.getMartyrBySlug(slug);
      if (!existing) break;
      slug = makeSlugCandidate(fullName);
    }
  }

  const rawImageUrl = field(body, 'imageUrl', 2048);
  let imageUrl = '';
  if (rawImageUrl) {
    const valid = validateHttpUrl(rawImageUrl);
    if (!valid) errors.push('لینک تصویر معتبر نیست؛ باید با http یا https شروع شود.');
    else imageUrl = valid;
  }

  let sortOrder = 0;
  const rawSort = field(body, 'sortOrder', 10);
  if (rawSort !== '') {
    const parsed = Number.parseInt(rawSort, 10);
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > 9999) errors.push('ترتیب نمایش باید عددی بین ۰ تا ۹۹۹۹ باشد.');
    else sortOrder = parsed;
  }

  const data = {
    slug,
    fullName,
    fatherName: field(body, 'fatherName', 80),
    birthDate: field(body, 'birthDate', 30),
    birthPlace: field(body, 'birthPlace', 120),
    martyrdomDate: field(body, 'martyrdomDate', 30),
    martyrdomPlace: field(body, 'martyrdomPlace', 120),
    operation: field(body, 'operation', 120),
    role: field(body, 'role', 80),
    biography: String(body.biography ?? '').trim().slice(0, 20000),
    testament: String(body.testament ?? '').trim().slice(0, 20000),
    imageUrl,
    imageData: uploadedImage ? uploadedImage.buffer : null,
    imageMime: uploadedImage ? uploadedImage.mime : '',
    imageAction: uploadedImage ? 'set' : (removeImage ? 'clear' : 'keep'),
    testamentData: uploadedTestament ? uploadedTestament.buffer : null,
    testamentMime: uploadedTestament ? uploadedTestament.mime : '',
    testamentFilename: uploadedTestament ? uploadedTestament.filename : '',
    testamentAction: uploadedTestament ? 'set' : (removeTestamentFile ? 'clear' : 'keep'),
    isPublished: body.isPublished === 'on' || body.isPublished === 'true' || body.isPublished === '1',
    sortOrder,
  };
  return { data, errors };
}

const MARTYR_IMAGE_MAX_BYTES = 2 * 1024 * 1024;
const MARTYR_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const TESTAMENT_MAX_BYTES = 5 * 1024 * 1024;
const TESTAMENT_MIMES = ['application/pdf', 'text/plain', ...MARTYR_IMAGE_MIMES];

function detectTestamentMime(buffer, originalname = '') {
  if (!buffer || buffer.length === 0) return null;
  if (buffer.length >= 5 && buffer.toString('ascii', 0, 5) === '%PDF-') return 'application/pdf';
  const imageMime = detectImageMime(buffer);
  if (imageMime) return imageMime;
  if (/\.txt$/i.test(String(originalname || ''))) {
    if (buffer.includes(0)) return null;
    try {
      new TextDecoder('utf-8', { fatal: true }).decode(buffer);
      return 'text/plain';
    } catch {
      return null;
    }
  }
  return null;
}

function sanitizeTestamentFilename(originalname, mime) {
  const cleaned = String(originalname || '')
    .replace(/[\\/<>:"|?*\u0000-\u001f]/g, '_')
    .trim()
    .slice(0, 120);
  if (cleaned) return cleaned;
  const extByMime = {
    'application/pdf': '.pdf', 'text/plain': '.txt',
    'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif',
  };
  return `testament${extByMime[mime] || ''}`;
}

function detectImageMime(buffer) {
  if (!buffer || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return 'image/png';
  if (buffer.toString('ascii', 0, 4) === 'GIF8') return 'image/gif';
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

const martyrUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: TESTAMENT_MAX_BYTES, files: 2 },
  fileFilter: (req, file, cb) => {
    const allowed = file.fieldname === 'testamentFile'
      ? TESTAMENT_MIMES.includes(file.mimetype)
      : MARTYR_IMAGE_MIMES.includes(file.mimetype);
    if (allowed) return cb(null, true);
    const err = new Error('invalid_file_type');
    err.code = 'INVALID_FILE_TYPE';
    return cb(err);
  },
});

function csrfValidAfterUpload(req) {
  const sent = (req.body && req.body._csrf) || '';
  const expected = req.cookies[CSRF_COOKIE] || '';
  return Boolean(sent && expected && safeEqualString(String(sent), String(expected)));
}

function martyrImageUpload(mode) {
  return (req, res, next) => {
    martyrUpload.fields([
      { name: 'image', maxCount: 1 },
      { name: 'testamentFile', maxCount: 1 },
    ])(req, res, async (uploadErr) => {
      const imageFile = req.files && req.files.image ? req.files.image[0] : null;
      const testamentFile = req.files && req.files.testamentFile ? req.files.testamentFile[0] : null;
      let message = '';
      if (uploadErr) {
        message = uploadErr.code === 'LIMIT_FILE_SIZE'
          ? 'حجم یکی از فایل‌ها بیش از حد مجاز است؛ تصویر حداکثر ۲ مگابایت و فایل وصیت‌نامه حداکثر ۵ مگابایت باشد.'
          : 'نوع یکی از فایل‌های انتخاب‌شده مجاز نیست؛ برای وصیت‌نامه فقط PDF، تصویر (JPG، PNG، WebP، GIF) یا فایل متنی (TXT) و برای تصویر فقط JPG، PNG، WebP یا GIF آپلود کنید.';
      } else {
        if (imageFile && imageFile.size > 0) {
          if (imageFile.size > MARTYR_IMAGE_MAX_BYTES) {
            message = 'حجم تصویر بیش از حد مجاز (۲ مگابایت) است؛ تصویر کوچک‌تری انتخاب کنید.';
          } else {
            const mime = detectImageMime(imageFile.buffer);
            if (!mime) {
              message = 'فایل انتخاب‌شده تصویر معتبر نیست؛ فقط JPG، PNG، WebP یا GIF آپلود کنید.';
            } else {
              req.uploadedImage = { buffer: imageFile.buffer, mime };
            }
          }
        }
        if (!message && testamentFile && testamentFile.size > 0) {
          const mime = detectTestamentMime(testamentFile.buffer, testamentFile.originalname);
          if (!mime) {
            message = 'فایل وصیت‌نامه معتبر نیست؛ فقط PDF، تصویر (JPG، PNG، WebP، GIF) یا فایل متنی (TXT) با حجم حداکثر ۵ مگابایت آپلود کنید.';
          } else {
            req.uploadedTestament = {
              buffer: testamentFile.buffer,
              mime,
              filename: sanitizeTestamentFilename(testamentFile.originalname, mime),
            };
          }
        }
      }
      if (message) {
        const body = req.body || {};
        if (mode === 'edit') {
          const existing = await store.getMartyrById(req.params.id).catch(() => null);
          if (!existing) return res.status(404).type('html').send(views.notFoundPage(res.locals.siteSettings || {}));
          const merged = {
            ...existing, ...body, id: existing.id,
            slug: body.slug || existing.slug,
            hasImage: existing.hasImage,
            hasTestamentFile: existing.hasTestamentFile,
            testamentFilename: existing.testamentFilename,
          };
          return res.status(400).type('html').send(views.martyrFormPage({
            admin: req.admin, csrfToken: req.csrfToken, martyr: merged, errors: [message], isEdit: true,
          }));
        }
        return res.status(400).type('html').send(views.martyrFormPage({
          admin: req.admin, csrfToken: req.csrfToken, martyr: { ...body }, errors: [message], isEdit: false,
        }));
      }
      if (!csrfValidAfterUpload(req)) {
        return res.status(403).type('html').send(views.errorPage(res.locals.siteSettings || {}));
      }
      return next();
    });
  }
}

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers (Helmet-style, without extra dependency)
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    // اسکیمای سئو (JSON-LD) به‌صورت هش‌شده مجاز می‌شود؛ بدون 'unsafe-inline'
    const originalSend = res.send.bind(res);
    res.send = function sendWithSeoHash(body) {
      try {
        if (typeof body === 'string' && body.includes('application/ld+json')) {
          const hashes = [...body.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
            .map((m) => `'sha256-${crypto.createHash('sha256').update(m[1], 'utf8').digest('base64')}'`);
          if (hashes.length) {
            const current = res.getHeader('Content-Security-Policy');
            if (typeof current === 'string') {
              res.setHeader('Content-Security-Policy', current.replace("script-src 'self'", `script-src 'self' ${hashes.join(' ')}`));
            }
          }
        }
      } catch { /* هش سئو نباید درخواست را خراب کند */ }
      return originalSend(body);
    };
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "base-uri 'self'",
        "object-src 'none'",
        "frame-ancestors 'none'",
        "form-action 'self'",
        "script-src 'self'",
        "style-src 'self'",
        "img-src 'self' data: https: http:",
        "font-src 'self' data:",
        "connect-src 'self'",
        "manifest-src 'self'",
      ].join('; ')
    );
    if (isSecureRequest(req)) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  app.use((req, res, next) => {
    req.cookies = parseCookies(req);
    next();
  });

  app.use(express.urlencoded({ extended: false, limit: '100kb' }));
  app.use(express.json({ limit: '100kb' }));

  // CSRF cookie (double-submit): token در کوکی و در فیلد مخفی فرم‌ها قرار می‌گیرد.
  app.use((req, res, next) => {
    if (!req.cookies[CSRF_COOKIE]) {
      const token = randomToken(32);
      setCookie(res, CSRF_COOKIE, token, { maxAgeSeconds: SESSION_MAX_AGE_SECONDS, secure: isSecureRequest(req) });
      req.csrfToken = token;
    } else {
      req.csrfToken = req.cookies[CSRF_COOKIE];
    }
    next();
  });

  app.use((req, res, next) => {
    if (req.method !== 'POST') return next();
    const contentType = String(req.headers['content-type'] || '').toLowerCase();
    const isMartyrImageUpload = contentType.includes('multipart/form-data')
      && /^\/admin\/martyrs(?:\/[^/]+)?$/.test(req.path);
    if (isMartyrImageUpload) return next();
    const sent = (req.body && req.body._csrf) || req.headers['x-csrf-token'] || '';
    const expected = req.cookies[CSRF_COOKIE] || '';
    if (!sent || !expected || !safeEqualString(String(sent), String(expected))) {
      return res.status(403).type('html').send(views.errorPage(res.locals.siteSettings || {}));
    }
    return next();
  });

  app.get('/sw.js', (req, res) => {
    res.set('Cache-Control', 'no-cache');
    res.set('Service-Worker-Allowed', '/');
    return res.sendFile(path.join(config.rootDir, 'public', 'sw.js'));
  });

  app.use(express.static(path.join(config.rootDir, 'public'), {
    index: false,
    maxAge: config.isProduction ? '1d' : 0,
  }));

  async function getCurrentAdmin(req) {
    const payload = verifySession(req.cookies[SESSION_COOKIE]);
    if (!payload) return null;
    const user = await store.findUserById(payload.uid);
    if (!user || !user.isActive || user.username !== payload.username) return null;
    return user;
  }

  const requireAdmin = asyncHandler(async (req, res, next) => {
    const admin = await getCurrentAdmin(req);
    if (!admin) {
      const nextUrl = validateNext(req.originalUrl);
      return res.redirect(`/admin/login?next=${encodeURIComponent(nextUrl)}`);
    }
    req.admin = admin;
    return next();
  });

  function baseUrl(req) {
    return `${req.protocol}://${req.get('host')}`;
  }

  // ---------- Health / SEO endpoints ----------
  app.get('/healthz', (req, res) => {
    res.json({ ok: true, service: 'bahabad-martyrs', time: new Date().toISOString() });
  });

  app.get('/robots.txt', (req, res) => {
    res.type('text/plain').send([
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /api/',
      '',
      `Sitemap: ${baseUrl(req)}/sitemap.xml`,
      '',
    ].join('\n'));
  });

  app.get('/sitemap.xml', asyncHandler(async (req, res) => {
    const martyrs = (await store.getAllMartyrs()).filter((m) => m.isPublished);
    const base = baseUrl(req);
    const today = new Date().toISOString().slice(0, 10);
    const urls = [
      { loc: `${base}/`, lastmod: today, priority: '1.0', changefreq: 'weekly' },
      { loc: `${base}/martyrs`, lastmod: today, priority: '0.9', changefreq: 'weekly' },
      { loc: `${base}/about`, lastmod: today, priority: '0.5', changefreq: 'yearly' },
      ...martyrs.map((m) => {
        const imageLoc = m.hasImage
          ? `${base}/martyrs/${encodeURIComponent(m.slug)}/image`
          : (m.imageUrl || '');
        return {
          loc: `${base}/martyrs/${encodeURIComponent(m.slug)}`,
          lastmod: (m.updatedAt && /^\d{4}-\d{2}-\d{2}/.test(m.updatedAt)) ? m.updatedAt.slice(0, 10) : today,
          priority: '0.8',
          changefreq: 'monthly',
          image: imageLoc ? { loc: imageLoc, caption: `تصویر شهید ${m.fullName}` } : null,
        };
      }),
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.map((u) => `  <url><loc>${escXml(u.loc)}</loc><lastmod>${escXml(u.lastmod)}</lastmod><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority>${u.image ? `\n    <image:image><image:loc>${escXml(u.image.loc)}</image:loc><image:caption>${escXml(u.image.caption)}</image:caption></image:image>` : ''}</url>`).join('\n')}\n</urlset>\n`;
    res.type('application/xml').send(xml);
  }));

  // تنظیمات سایت (متن‌های قابل ویرایش) برای همهٔ صفحات عمومی و پنل
  app.use(async (req, res, next) => {
    if (req.path.endsWith('/image') || req.path.endsWith('/testament-file')) {
      res.locals.siteSettings = {};
      return next();
    }
    try { res.locals.siteSettings = await store.getSiteSettings(); } catch { res.locals.siteSettings = {}; }
    return next();
  });

  // ---------- Public pages ----------
  app.get('/', asyncHandler(async (req, res) => {
    const [featuredResult, stats, options] = await Promise.all([
      store.listMartyrs({ publishedOnly: true, page: 1, limit: 3 }),
      store.getStats(),
      store.getFilterOptions({ publishedOnly: true }),
    ]);
    res.type('html').send(views.homePage({
      featured: featuredResult.items,
      totalRecords: stats.publishedMartyrs,
      operations: options.operations,
      siteUrl: baseUrl(req),
      settings: res.locals.siteSettings || {},
    }));
  }));

  app.get('/martyrs', asyncHandler(async (req, res) => {
    const q = String(req.query.q || '').trim().slice(0, 200);
    const operation = String(req.query.operation || '').trim().slice(0, 120);
    const role = String(req.query.role || '').trim().slice(0, 80);
    const page = Math.max(1, Number.parseInt(req.query.page || '1', 10) || 1);
    const [result, options] = await Promise.all([
      store.listMartyrs({ q, operation, role, publishedOnly: true, page, limit: 12 }),
      store.getFilterOptions({ publishedOnly: true }),
    ]);
    res.type('html').send(views.martyrListPage({
      items: result.items,
      total: result.total,
      q, operation, role,
      operations: options.operations,
      roles: options.roles,
      page: result.page,
      totalPages: result.totalPages,
      siteUrl: baseUrl(req),
      settings: res.locals.siteSettings || {},
    }));
  }));

  app.get('/martyrs/:slug/image', asyncHandler(async (req, res) => {
    const image = await store.getMartyrImage(req.params.slug);
    if (!image) return res.status(404).type('text').send('تصویری یافت نشد');
    if (!image.isPublished) {
      const admin = await getCurrentAdmin(req);
      if (!admin) return res.status(404).type('text').send('تصویری یافت نشد');
    }
    res.set('Content-Type', image.mime);
    res.set('Content-Length', String(image.buffer.length));
    res.set('Cache-Control', 'public, max-age=3600');
    res.set('Content-Security-Policy', "default-src 'none'; sandbox");
    return res.send(image.buffer);
  }));

  app.get('/martyrs/:slug/testament-file', asyncHandler(async (req, res) => {
    const file = await store.getTestamentFile(req.params.slug);
    if (!file) return res.status(404).type('text').send('فایل وصیت‌نامه‌ای یافت نشد');
    if (!file.isPublished) {
      const admin = await getCurrentAdmin(req);
      if (!admin) return res.status(404).type('text').send('فایل وصیت‌نامه‌ای یافت نشد');
    }
    res.set('Content-Type', file.mime === 'text/plain' ? 'text/plain; charset=utf-8' : file.mime);
    res.set('Content-Length', String(file.buffer.length));
    res.set('Cache-Control', 'public, max-age=3600');
    res.set('Content-Security-Policy', "default-src 'none'; sandbox");
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(file.filename || 'testament')}`);
    return res.send(file.buffer);
  }));

  app.get('/martyrs/:slug', asyncHandler(async (req, res) => {
    const martyr = await store.getMartyrBySlug(req.params.slug, { publishedOnly: true });
    if (!martyr) return res.status(404).type('html').send(views.notFoundPage(res.locals.siteSettings || {}));
    const relatedResult = await store.listMartyrs({ publishedOnly: true, page: 1, limit: 4 });
    const related = relatedResult.items.filter((m) => m.id !== martyr.id).slice(0, 3);
    return res.type('html').send(views.martyrDetailPage({ martyr, related, siteUrl: baseUrl(req), settings: res.locals.siteSettings || {} }));
  }));

  app.get('/about', (req, res) => {
    res.type('html').send(views.aboutPage(baseUrl(req), res.locals.siteSettings || {}));
  });

  // ---------- Public read-only API ----------
  app.get('/api/martyrs', asyncHandler(async (req, res) => {
    const q = String(req.query.q || '').trim().slice(0, 200);
    const operation = String(req.query.operation || '').trim().slice(0, 120);
    const role = String(req.query.role || '').trim().slice(0, 80);
    const page = Math.max(1, Number.parseInt(req.query.page || '1', 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit || '12', 10) || 12));
    const result = await store.listMartyrs({ q, operation, role, publishedOnly: true, page, limit });
    res.json({ data: result.items, pagination: { total: result.total, page: result.page, limit: result.limit, totalPages: result.totalPages } });
  }));

  app.get('/api/martyrs/:slug', asyncHandler(async (req, res) => {
    const martyr = await store.getMartyrBySlug(req.params.slug, { publishedOnly: true });
    if (!martyr) return res.status(404).json({ error: 'شهید یافت نشد' });
    return res.json({ data: martyr });
  }));

  // ---------- Auth ----------
  app.get('/admin/login', asyncHandler(async (req, res) => {
    const admin = await getCurrentAdmin(req);
    if (admin) return res.redirect('/admin');
    return res.type('html').send(views.loginPage({
      csrfToken: req.csrfToken,
      next: validateNext(req.query.next),
      settings: res.locals.siteSettings || {},
    }));
  }));

  app.post('/admin/login', asyncHandler(async (req, res) => {
    const username = String(req.body.username || '').trim().toLowerCase().slice(0, 64);
    const password = String(req.body.password || '');
    const next = validateNext(req.body.next);
    const key = loginKey(req, username);

    if (isLoginLocked(key)) {
      return res.status(429).type('html').send(views.loginPage({
        csrfToken: req.csrfToken,
        settings: res.locals.siteSettings || {},
        next,
        error: 'به دلیل تلاش‌های ناموفق زیاد، ورود موقتاً قفل شده است. ۱۵ دقیقه دیگر دوباره تلاش کنید.',
      }));
    }

    const user = username ? await store.findUserByUsername(username) : null;
    const ok = Boolean(user && user.isActive && verifyPassword(password, user.passwordSalt, user.passwordHash));

    if (!ok) {
      recordLoginFailure(key);
      await store.addAudit({
        userId: user ? user.id : null,
        username: username || '—',
        action: 'auth.login.failed',
        details: 'تلاش ناموفق برای ورود',
        ip: req.ip || '',
      });
      return res.status(401).type('html').send(views.loginPage({
        csrfToken: req.csrfToken,
        settings: res.locals.siteSettings || {},
        next,
        error: 'نام کاربری یا رمز عبور درست نیست.',
      }));
    }

    loginAttempts.delete(key);
    const payload = {
      uid: user.id,
      username: user.username,
      exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
    };
    setCookie(res, SESSION_COOKIE, signSession(payload), { maxAgeSeconds: SESSION_MAX_AGE_SECONDS, secure: isSecureRequest(req) });
    // Rotate CSRF token after login
    const newCsrf = randomToken(32);
    setCookie(res, CSRF_COOKIE, newCsrf, { maxAgeSeconds: SESSION_MAX_AGE_SECONDS, secure: isSecureRequest(req) });
    req.csrfToken = newCsrf;

    await store.touchLastLogin(user.id);
    await store.addAudit({ userId: user.id, username: user.username, action: 'auth.login.success', details: 'ورود موفق به پنل', ip: req.ip || '' });
    return res.redirect(next);
  }));

  // All routes below under /admin require a valid admin session.
  app.use('/admin', requireAdmin);

  app.post('/admin/logout', asyncHandler(async (req, res) => {
    await store.addAudit({ userId: req.admin.id, username: req.admin.username, action: 'auth.logout', details: 'خروج از پنل', ip: req.ip || '' });
    clearCookie(res, SESSION_COOKIE, { secure: isSecureRequest(req) });
    return res.redirect('/admin/login?notice=logout');
  }));

  app.get('/admin', asyncHandler(async (req, res) => {
    const [stats, recentMartyrs, recentAudit] = await Promise.all([
      store.getStats(),
      store.listMartyrs({ publishedOnly: false, page: 1, limit: 5 }),
      store.listAudit(8),
    ]);
    const dbWarning = store.mode === 'json'
      ? 'حالت محلی JSON فعال است. برای انتشار روی Render حتماً DATABASE_URL دیتابیس Neon را تنظیم کنید، وگرنه داده‌ها روی فایل موقت ذخیره می‌شوند و با deploy پاک خواهند شد.'
      : '';
    res.type('html').send(views.dashboardPage({
      admin: req.admin,
      csrfToken: req.csrfToken,
      stats,
      modeLabel: store.modeLabel,
      dbWarning,
      recentMartyrs: recentMartyrs.items,
      recentAudit,
      notice: noticeFromQuery(req),
    }));
  }));

  // ---------- Admin: Martyrs ----------
  app.get('/admin/martyrs', asyncHandler(async (req, res) => {
    const q = String(req.query.q || '').trim().slice(0, 200);
    const page = Math.max(1, Number.parseInt(req.query.page || '1', 10) || 1);
    const result = await store.listMartyrs({ q, publishedOnly: false, page, limit: 15 });
    res.type('html').send(views.adminMartyrsPage({
      admin: req.admin,
      csrfToken: req.csrfToken,
      items: result.items,
      total: result.total,
      q,
      page: result.page,
      totalPages: result.totalPages,
      notice: noticeFromQuery(req),
    }));
  }));

  app.get('/admin/martyrs/new', (req, res) => {
    res.type('html').send(views.martyrFormPage({
      admin: req.admin,
      csrfToken: req.csrfToken,
      martyr: { isPublished: true, sortOrder: 10 },
      isEdit: false,
    }));
  });

  app.post('/admin/martyrs', requireAdmin, martyrImageUpload('create'), asyncHandler(async (req, res) => {
    const { data, errors } = await parseMartyrForm(req.body, { uploadedImage: req.uploadedImage || null, uploadedTestament: req.uploadedTestament || null });
    if (errors.length) {
      return res.status(400).type('html').send(views.martyrFormPage({
        admin: req.admin, csrfToken: req.csrfToken, martyr: data, errors, isEdit: false,
      }));
    }
    const created = await store.createMartyr(data);
    await store.addAudit({ userId: req.admin.id, username: req.admin.username, action: 'martyr.create', details: `شهید ${created.fullName} (${created.slug})${req.uploadedImage ? ' + تصویر آپلودشده' : ''}${req.uploadedTestament ? ' + فایل وصیت‌نامه' : ''}`, ip: req.ip || '' });
    return res.redirect('/admin/martyrs?notice=created');
  }));

  app.get('/admin/martyrs/:id/edit', asyncHandler(async (req, res) => {
    const martyr = await store.getMartyrById(req.params.id);
    if (!martyr) return res.status(404).type('html').send(views.notFoundPage(res.locals.siteSettings || {}));
    return res.type('html').send(views.martyrFormPage({
      admin: req.admin, csrfToken: req.csrfToken, martyr, isEdit: true,
    }));
  }));

  app.post('/admin/martyrs/:id', requireAdmin, martyrImageUpload('edit'), asyncHandler(async (req, res) => {
    const existing = await store.getMartyrById(req.params.id);
    if (!existing) return res.status(404).type('html').send(views.notFoundPage(res.locals.siteSettings || {}));
    const { data, errors } = await parseMartyrForm(req.body, {
      existingId: existing.id,
      uploadedImage: req.uploadedImage || null,
      removeImage: req.body.removeImage === 'on' || req.body.removeImage === '1',
      uploadedTestament: req.uploadedTestament || null,
      removeTestamentFile: req.body.removeTestamentFile === 'on' || req.body.removeTestamentFile === '1',
    });
    if (errors.length) {
      return res.status(400).type('html').send(views.martyrFormPage({
        admin: req.admin, csrfToken: req.csrfToken, martyr: { ...data, id: existing.id }, errors, isEdit: true,
      }));
    }
    const updated = await store.updateMartyr(existing.id, data);
    await store.addAudit({ userId: req.admin.id, username: req.admin.username, action: 'martyr.update', details: `شهید ${updated.fullName} (${updated.slug})`, ip: req.ip || '' });
    return res.redirect('/admin/martyrs?notice=updated');
  }));

  app.post('/admin/martyrs/:id/delete', asyncHandler(async (req, res) => {
    const existing = await store.getMartyrById(req.params.id);
    if (!existing) return res.status(404).type('html').send(views.notFoundPage(res.locals.siteSettings || {}));
    await store.deleteMartyr(existing.id);
    await store.addAudit({ userId: req.admin.id, username: req.admin.username, action: 'martyr.delete', details: `شهید ${existing.fullName} (${existing.slug})`, ip: req.ip || '' });
    return res.redirect('/admin/martyrs?notice=deleted');
  }));

  // ---------- Admin: Users ----------
  app.get('/admin/users', asyncHandler(async (req, res) => {
    const users = await store.listUsers();
    res.type('html').send(views.usersPage({ admin: req.admin, csrfToken: req.csrfToken, users, notice: noticeFromQuery(req) }));
  }));

  app.post('/admin/users', asyncHandler(async (req, res) => {
    const username = String(req.body.username || '').trim().toLowerCase();
    const displayName = String(req.body.displayName || '').trim().slice(0, 80) || username;
    const password = String(req.body.password || '');
    const confirmPassword = String(req.body.confirmPassword || '');
    const errors = [];
    if (!/^[a-z0-9_.-]{3,32}$/.test(username)) errors.push('نام کاربری باید ۳ تا ۳۲ نویسه و شامل حروف انگلیسی، عدد، نقطه، خط تیره یا آندرلاین باشد.');
    if (password.length < 10) errors.push('رمز عبور باید دست‌کم ۱۰ نویسه باشد.');
    if (password !== confirmPassword) errors.push('رمز عبور و تکرار آن یکسان نیستند.');
    if (!errors.length) {
      const existing = await store.findUserByUsername(username);
      if (existing) errors.push('این نام کاربری قبلاً استفاده شده است.');
    }
    if (errors.length) {
      const users = await store.listUsers();
      return res.status(400).type('html').send(views.usersPage({
        admin: req.admin, csrfToken: req.csrfToken, users, errors,
        old: { username, displayName: String(req.body.displayName || '') },
      }));
    }
    const { hash, salt } = hashPassword(password);
    const created = await store.createUser({ username, displayName, passwordHash: hash, passwordSalt: salt });
    await store.addAudit({ userId: req.admin.id, username: req.admin.username, action: 'user.create', details: `مدیر ${created.username}`, ip: req.ip || '' });
    return res.redirect('/admin/users?notice=userCreated');
  }));

  app.post('/admin/users/:id/password', asyncHandler(async (req, res) => {
    const target = await store.findUserById(req.params.id);
    if (!target) return res.status(404).type('html').send(views.notFoundPage(res.locals.siteSettings || {}));
    const errors = [];
    const password = String(req.body.password || '');
    const confirmPassword = String(req.body.confirmPassword || '');
    if (target.id === req.admin.id) {
      const current = String(req.body.currentPassword || '');
      if (!verifyPassword(current, target.passwordSalt, target.passwordHash)) errors.push('رمز فعلی درست نیست.');
    }
    if (password.length < 10) errors.push('رمز جدید باید دست‌کم ۱۰ نویسه باشد.');
    if (password !== confirmPassword) errors.push('رمز جدید و تکرار آن یکسان نیستند.');
    if (errors.length) {
      const users = await store.listUsers();
      return res.status(400).type('html').send(views.usersPage({ admin: req.admin, csrfToken: req.csrfToken, users, errors }));
    }
    const { hash, salt } = hashPassword(password);
    await store.updateUserPassword(target.id, hash, salt);
    await store.addAudit({ userId: req.admin.id, username: req.admin.username, action: 'user.password.reset', details: `رمز مدیر ${target.username}`, ip: req.ip || '' });
    return res.redirect(target.id === req.admin.id ? '/admin/account?notice=passwordChanged' : '/admin/users?notice=passwordChanged');
  }));

  app.post('/admin/users/:id/toggle-active', asyncHandler(async (req, res) => {
    const target = await store.findUserById(req.params.id);
    if (!target) return res.status(404).type('html').send(views.notFoundPage(res.locals.siteSettings || {}));
    if (target.id === req.admin.id) {
      const users = await store.listUsers();
      return res.status(400).type('html').send(views.usersPage({ admin: req.admin, csrfToken: req.csrfToken, users, errors: ['نمی‌توانید حساب خودتان را غیرفعال کنید.'] }));
    }
    if (target.isActive) {
      const users = await store.listUsers();
      const activeCount = users.filter((u) => u.isActive).length;
      if (activeCount <= 1) {
        return res.status(400).type('html').send(views.usersPage({ admin: req.admin, csrfToken: req.csrfToken, users, errors: ['آخرین مدیر فعال را نمی‌توان غیرفعال کرد.'] }));
      }
    }
    await store.setUserActive(target.id, !target.isActive);
    await store.addAudit({ userId: req.admin.id, username: req.admin.username, action: target.isActive ? 'user.deactivate' : 'user.activate', details: `مدیر ${target.username}`, ip: req.ip || '' });
    return res.redirect(`/admin/users?notice=${target.isActive ? 'userInactive' : 'userActive'}`);
  }));

  app.post('/admin/users/:id/delete', asyncHandler(async (req, res) => {
    const target = await store.findUserById(req.params.id);
    if (!target) return res.status(404).type('html').send(views.notFoundPage(res.locals.siteSettings || {}));
    if (target.id === req.admin.id) {
      const users = await store.listUsers();
      return res.status(400).type('html').send(views.usersPage({ admin: req.admin, csrfToken: req.csrfToken, users, errors: ['نمی‌توانید خودتان را حذف کنید.'] }));
    }
    const users = await store.listUsers();
    if (target.isActive && users.filter((u) => u.isActive).length <= 1) {
      return res.status(400).type('html').send(views.usersPage({ admin: req.admin, csrfToken: req.csrfToken, users, errors: ['آخرین مدیر فعال قابل حذف نیست.'] }));
    }
    await store.deleteUser(target.id);
    await store.addAudit({ userId: req.admin.id, username: req.admin.username, action: 'user.delete', details: `مدیر ${target.username}`, ip: req.ip || '' });
    return res.redirect('/admin/users?notice=userDeleted');
  }));

  // ---------- Admin: Account ----------
  app.get('/admin/settings', asyncHandler(async (req, res) => {
    const settings = await store.getSiteSettings();
    return res.type('html').send(views.settingsPage({
      admin: req.admin, csrfToken: req.csrfToken, settings, notice: noticeFromQuery(req),
    }));
  }));

  app.post('/admin/settings', asyncHandler(async (req, res) => {
    const limits = {
      siteTitle: 120, siteTagline: 160, siteDescription: 320,
      heroKicker: 120, heroTitle: 200, heroLead: 600,
      heroQuote: 500, heroQuoteAuthor: 120,
      featuredKicker: 120, featuredTitle: 120,
      homeAboutTitle: 160, homeAboutText: 20000,
      listIntro: 600, aboutTitle: 160, aboutText: 20000,
      footerText: 2000, footerQuote: 500, footerQuoteAuthor: 120,
    };
    const values = {};
    for (const [key, max] of Object.entries(limits)) {
      values[key] = String(req.body[key] ?? '').trim().slice(0, max);
    }
    await store.updateSiteSettings(values);
    await store.addAudit({
      userId: req.admin.id, username: req.admin.username,
      action: 'site.settings.update', details: 'متن‌ها و عنوان سایت از پنل ویرایش شد', ip: req.ip || '',
    });
    return res.redirect('/admin/settings?notice=settingsSaved');
  }));

  app.get('/admin/account', (req, res) => {
    res.type('html').send(views.accountPage({ admin: req.admin, csrfToken: req.csrfToken, notice: noticeFromQuery(req) }));
  });

  app.post('/admin/account/profile', asyncHandler(async (req, res) => {
    const displayName = String(req.body.displayName || '').trim().slice(0, 80);
    if (displayName.length < 1) {
      return res.status(400).type('html').send(views.accountPage({ admin: req.admin, csrfToken: req.csrfToken, errors: ['نام نمایشی نمی‌تواند خالی باشد.'] }));
    }
    await store.updateUserProfile(req.admin.id, { displayName });
    await store.addAudit({ userId: req.admin.id, username: req.admin.username, action: 'account.profile.update', details: `نام نمایشی: ${displayName}`, ip: req.ip || '' });
    return res.redirect('/admin/account?notice=profileUpdated');
  }));

  app.post('/admin/account/password', asyncHandler(async (req, res) => {
    const errors = [];
    const current = String(req.body.currentPassword || '');
    const password = String(req.body.password || '');
    const confirmPassword = String(req.body.confirmPassword || '');
    if (!verifyPassword(current, req.admin.passwordSalt, req.admin.passwordHash)) errors.push('رمز فعلی درست نیست.');
    if (password.length < 10) errors.push('رمز جدید باید دست‌کم ۱۰ نویسه باشد.');
    if (password !== confirmPassword) errors.push('رمز جدید و تکرار آن یکسان نیستند.');
    if (errors.length) {
      return res.status(400).type('html').send(views.accountPage({ admin: req.admin, csrfToken: req.csrfToken, errors }));
    }
    const { hash, salt } = hashPassword(password);
    await store.updateUserPassword(req.admin.id, hash, salt);
    await store.addAudit({ userId: req.admin.id, username: req.admin.username, action: 'account.password.changed', details: 'تغییر رمز عبور حساب شخصی', ip: req.ip || '' });
    return res.redirect('/admin/account?notice=passwordChanged');
  }));

  // ---------- Admin: Audit & Export ----------
  app.get('/admin/audit', asyncHandler(async (req, res) => {
    const items = await store.listAudit(100);
    res.type('html').send(views.auditPage({ admin: req.admin, csrfToken: req.csrfToken, items }));
  }));

  app.get('/admin/export.json', asyncHandler(async (req, res) => {
    const martyrs = await store.getAllMartyrs();
    await store.addAudit({ userId: req.admin.id, username: req.admin.username, action: 'data.export.json', details: `${martyrs.length} پرونده`, ip: req.ip || '' });
    const stamp = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Disposition', `attachment; filename="bahabad-martyrs-${stamp}.json"`);
    res.type('application/json').send(JSON.stringify({ exportedAt: new Date().toISOString(), source: store.modeLabel, count: martyrs.length, martyrs }, null, 2));
  }));

  app.get('/admin/export.csv', asyncHandler(async (req, res) => {
    const martyrs = await store.getAllMartyrs();
    await store.addAudit({ userId: req.admin.id, username: req.admin.username, action: 'data.export.csv', details: `${martyrs.length} پرونده`, ip: req.ip || '' });
    const headers = ['نام شهید', 'نام پدر', 'تاریخ تولد', 'محل تولد', 'تاریخ شهادت', 'محل شهادت', 'عملیات', 'سمت', 'منتشرشده', 'لینک تصویر', 'نشانی اینترنتی'];
    const keys = ['fullName', 'fatherName', 'birthDate', 'birthPlace', 'martyrdomDate', 'martyrdomPlace', 'operation', 'role', 'isPublished', 'imageUrl', 'slug'];
    const lines = [headers.join(','), ...martyrs.map((m) => keys.map((k) => csvCell(m[k])).join(','))];
    const stamp = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Disposition', `attachment; filename="bahabad-martyrs-${stamp}.csv"`);
    res.type('text/csv; charset=utf-8').send(`\uFEFF${lines.join('\r\n')}`);
  }));

  // ---------- 404 & errors ----------
  app.use((req, res) => {
    if (req.path.startsWith('/api/')) return res.status(404).json({ error: escapeHtml('یافت نشد') });
    return res.status(404).type('html').send(views.notFoundPage(res.locals.siteSettings || {}));
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error('[app] error:', err && err.stack ? err.stack : err);
    if (res.headersSent) return;
    if (req.path.startsWith('/api/')) return res.status(500).json({ error: 'خطای داخلی سرور' });
    return res.status(500).type('html').send(views.errorPage(res.locals.siteSettings || {}));
  });

  return app;
}

module.exports = createApp;
