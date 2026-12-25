const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const config = require('./config');
const { hashPassword, generatePassword, normalizeText } = require('./security');

const MARTYR_TEXT_FIELDS = [
  'fullName', 'fatherName', 'birthDate', 'birthPlace', 'martyrdomDate',
  'martyrdomPlace', 'operation', 'role', 'biography', 'testament', 'imageUrl', 'slug',
];

function cleanDatabaseUrl(raw) {
  try {
    const url = new URL(raw);
    url.searchParams.delete('channel_binding');
    return url.toString();
  } catch {
    return raw;
  }
}

const SITE_SETTING_FIELDS = [
  ['siteTitle', 'site_title'], ['siteTagline', 'site_tagline'], ['siteDescription', 'site_description'],
  ['heroKicker', 'hero_kicker'], ['heroTitle', 'hero_title'], ['heroLead', 'hero_lead'],
  ['heroQuote', 'hero_quote'], ['heroQuoteAuthor', 'hero_quote_author'],
  ['featuredKicker', 'featured_kicker'], ['featuredTitle', 'featured_title'],
  ['homeAboutTitle', 'home_about_title'], ['homeAboutText', 'home_about_text'],
  ['listIntro', 'list_intro'], ['aboutTitle', 'about_title'], ['aboutText', 'about_text'],
  ['footerText', 'footer_text'], ['footerQuote', 'footer_quote'], ['footerQuoteAuthor', 'footer_quote_author'],
];

function emptySiteSettings() {
  const out = {};
  for (const [camel] of SITE_SETTING_FIELDS) out[camel] = '';
  return out;
}

function siteSettingsFromRows(rows) {
  const out = emptySiteSettings();
  const bySnake = Object.fromEntries(SITE_SETTING_FIELDS.map(([camel, snake]) => [snake, camel]));
  for (const row of rows || []) {
    const camel = bySnake[row.key];
    if (camel) out[camel] = row.value || '';
  }
  return out;
}

const MARTYR_SELECT = [
  'id', 'slug', 'full_name', 'father_name', 'birth_date', 'birth_place', 'martyrdom_date',
  'martyrdom_place', 'operation', 'role', 'biography', 'testament', 'image_url',
  '(image_data IS NOT NULL) AS has_image', 'image_mime', 'is_published', 'sort_order',
  '(testament_data IS NOT NULL) AS has_testament_file', 'testament_mime', 'testament_filename',
  'created_at', 'updated_at',
].join(', ');

function rowToMartyr(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    slug: row.slug || '',
    fullName: row.full_name || '',
    fatherName: row.father_name || '',
    birthDate: row.birth_date || '',
    birthPlace: row.birth_place || '',
    martyrdomDate: row.martyrdom_date || '',
    martyrdomPlace: row.martyrdom_place || '',
    operation: row.operation || '',
    role: row.role || '',
    biography: row.biography || '',
    testament: row.testament || '',
    imageUrl: row.image_url || '',
    hasImage: row.has_image !== undefined && row.has_image !== null ? Boolean(row.has_image) : Boolean(row.image_data),
    imageMime: row.image_mime || '',
    hasTestamentFile: row.has_testament_file !== undefined && row.has_testament_file !== null ? Boolean(row.has_testament_file) : Boolean(row.testament_data),
    testamentMime: row.testament_mime || '',
    testamentFilename: row.testament_filename || '',
    isPublished: Boolean(row.is_published),
    sortOrder: Number(row.sort_order || 0),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : '',
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : '',
  };
}

function jsonRowToMartyr(m) {
  if (!m) return null;
  const { imageDataBase64, testamentDataBase64, ...rest } = m;
  return {
    ...rest,
    hasImage: Boolean(imageDataBase64),
    imageMime: m.imageMime || '',
    hasTestamentFile: Boolean(testamentDataBase64),
    testamentMime: m.testamentMime || '',
    testamentFilename: m.testamentFilename || '',
  };
}

function rowToUser(row, { withSecrets = false } = {}) {
  if (!row) return null;
  const user = {
    id: Number(row.id),
    username: row.username || '',
    displayName: row.display_name || row.username || '',
    role: row.role || 'admin',
    isActive: Boolean(row.is_active),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : '',
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : '',
    lastLoginAt: row.last_login_at ? new Date(row.last_login_at).toISOString() : '',
  };
  if (withSecrets) {
    user.passwordHash = row.password_hash || '';
    user.passwordSalt = row.password_salt || '';
  }
  return user;
}

function rowToAudit(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    userId: row.user_id ? Number(row.user_id) : null,
    username: row.username || '',
    action: row.action || '',
    details: row.details || '',
    ip: row.ip || '',
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : '',
  };
}

function normalizeLimits(page, limit) {
  const safePage = Math.max(1, Number.parseInt(page || '1', 10) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number.parseInt(limit || '12', 10) || 12));
  return { page: safePage, limit: safeLimit, offset: (safePage - 1) * safeLimit };
}

class Store {
  constructor() {
    this.mode = config.databaseUrl ? 'postgres' : 'json';
    this.pool = null;
    this.data = null;
    this.dataFile = config.dataFile;
  }

  get modeLabel() {
    return this.mode === 'postgres' ? 'Neon / Postgres' : 'حالت محلی JSON (بدون DATABASE_URL)';
  }

  async init() {
    if (this.mode === 'postgres') {
      this.pool = new Pool({
        connectionString: cleanDatabaseUrl(config.databaseUrl),
        max: 5,
        idleTimeoutMillis: 10000,
        connectionTimeoutMillis: 10000,
      });
      this.pool.on('error', (err) => console.error('[db] خطای اتصال:', err.message));
      await this.initPostgres();
    } else {
      this.initJson();
    }
    await this.ensureBootstrapAdmin();
    console.log(`[store] Mode: ${this.modeLabel} | Data: ${this.mode === 'postgres' ? 'Postgres' : this.dataFile}`);
  }

  async initPostgres() {
    await this.pool.query('SELECT 1');
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS martyrs (
        id SERIAL PRIMARY KEY,
        slug TEXT NOT NULL UNIQUE,
        full_name TEXT NOT NULL,
        father_name TEXT NOT NULL DEFAULT '',
        birth_date TEXT NOT NULL DEFAULT '',
        birth_place TEXT NOT NULL DEFAULT '',
        martyrdom_date TEXT NOT NULL DEFAULT '',
        martyrdom_place TEXT NOT NULL DEFAULT '',
        operation TEXT NOT NULL DEFAULT '',
        role TEXT NOT NULL DEFAULT '',
        biography TEXT NOT NULL DEFAULT '',
        testament TEXT NOT NULL DEFAULT '',
        image_url TEXT NOT NULL DEFAULT '',
        is_published BOOLEAN NOT NULL DEFAULT TRUE,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      ALTER TABLE martyrs ADD COLUMN IF NOT EXISTS image_data BYTEA;
      ALTER TABLE martyrs ADD COLUMN IF NOT EXISTS image_mime TEXT NOT NULL DEFAULT '';
      ALTER TABLE martyrs ADD COLUMN IF NOT EXISTS testament_data BYTEA;
      ALTER TABLE martyrs ADD COLUMN IF NOT EXISTS testament_mime TEXT NOT NULL DEFAULT '';
      ALTER TABLE martyrs ADD COLUMN IF NOT EXISTS testament_filename TEXT NOT NULL DEFAULT '';
      CREATE INDEX IF NOT EXISTS idx_martyrs_published_sort ON martyrs (is_published, sort_order, id);
      CREATE INDEX IF NOT EXISTS idx_martyrs_operation ON martyrs (operation);

      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username TEXT NOT NULL,
        display_name TEXT NOT NULL DEFAULT '',
        password_hash TEXT NOT NULL,
        password_salt TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'admin',
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        last_login_at TIMESTAMPTZ
      );
      CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_lower ON users (LOWER(username));

      CREATE TABLE IF NOT EXISTS audit_logs (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        username TEXT NOT NULL DEFAULT '',
        action TEXT NOT NULL,
        details TEXT NOT NULL DEFAULT '',
        ip TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL DEFAULT ''
      );
    `);

    // بدون دادهٔ نمونه: شروع کاملاً خالی؛ محتوا از پنل مدیریت ثبت می‌شود
  }

  initJson() {
    fs.mkdirSync(path.dirname(this.dataFile), { recursive: true });
    if (fs.existsSync(this.dataFile)) {
      const raw = fs.readFileSync(this.dataFile, 'utf8');
      const parsed = JSON.parse(raw);
      this.data = {
        martyrs: Array.isArray(parsed.martyrs) ? parsed.martyrs : [],
        users: Array.isArray(parsed.users) ? parsed.users : [],
        audit: Array.isArray(parsed.audit) ? parsed.audit : [],
        settings: parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {},
      };
    } else {
      this.data = {
        martyrs: [],
        users: [],
        audit: [],
        settings: {},
      };
      this.persistJson();
      console.log(`[store] فایل داده محلی ساخته شد: ${this.dataFile}`);
    }
  }

  persistJson() {
    if (this.mode !== 'json') return;
    const tmp = `${this.dataFile}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2), 'utf8');
    fs.renameSync(tmp, this.dataFile);
  }

  async ensureBootstrapAdmin() {
    const users = await this.listUsers();
    if (users.length > 0) return;

    const username = config.adminUsername.toLowerCase();
    let password = config.adminPassword || '';
    let generated = false;
    if (!password || password.length < 10) {
      password = generatePassword(18);
      generated = true;
    }
    const { hash, salt } = hashPassword(password);
    const user = await this.createUser({
      username,
      displayName: 'مدیر سایت',
      passwordHash: hash,
      passwordSalt: salt,
    });
    await this.addAudit({
      userId: user.id,
      username: user.username,
      action: 'admin.bootstrap',
      details: 'حساب مدیر اولیه ساخته شد',
      ip: '',
    });

    console.log('\n================ حساب مدیر ساخته شد ================');
    console.log(`نام کاربری: ${username}`);
    if (generated) {
      console.log(`رمز موقت:  ${password}   <-- همین حالا ذخیره کنید؛ فقط این بار نمایش داده می‌شود`);
    } else {
      console.log('رمز عبور از ADMIN_PASSWORD خوانده شد.');
    }
    console.log('بعد از اولین ورود از بخش «حساب من» رمز را عوض کنید.');
    console.log('====================================================\n');
  }

  // ---------- تنظیمات سایت (متن‌های قابل ویرایش از پنل) ----------

  async getSiteSettings() {
    if (this.mode === 'postgres') {
      const { rows } = await this.pool.query('SELECT key, value FROM settings');
      return siteSettingsFromRows(rows);
    }
    const out = emptySiteSettings();
    for (const [camel, snake] of SITE_SETTING_FIELDS) {
      out[camel] = (this.data.settings && this.data.settings[snake]) || '';
    }
    return out;
  }

  async updateSiteSettings(values = {}) {
    if (this.mode === 'postgres') {
      for (const [camel, snake] of SITE_SETTING_FIELDS) {
        if (!(camel in values)) continue;
        await this.pool.query(
          `INSERT INTO settings (key, value) VALUES ($1, $2)
           ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
          [snake, String(values[camel] ?? '')]
        );
      }
      return this.getSiteSettings();
    }
    if (!this.data.settings || typeof this.data.settings !== 'object') this.data.settings = {};
    for (const [camel, snake] of SITE_SETTING_FIELDS) {
      if (camel in values) this.data.settings[snake] = String(values[camel] ?? '');
    }
    this.persistJson();
    return this.getSiteSettings();
  }

  // ---------- Martyrs ----------

  async insertMartyrPostgres(m) {
    const { rows } = await this.pool.query(
      `INSERT INTO martyrs
        (slug, full_name, father_name, birth_date, birth_place, martyrdom_date, martyrdom_place,
         operation, role, biography, testament, image_url, is_published, sort_order, image_data, image_mime,
         testament_data, testament_mime, testament_filename)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)
       RETURNING *`,
      [
        m.slug, m.fullName, m.fatherName || '', m.birthDate || '', m.birthPlace || '',
        m.martyrdomDate || '', m.martyrdomPlace || '', m.operation || '', m.role || '',
        m.biography || '', m.testament || '', m.imageUrl || '',
        Boolean(m.isPublished), Number(m.sortOrder || 0),
        m.imageData || null, m.imageMime || '',
        m.testamentData || null, m.testamentMime || '', m.testamentFilename || '',
      ]
    );
    return rowToMartyr(rows[0]);
  }

  async listMartyrs({ q = '', operation = '', role = '', publishedOnly = false, page = 1, limit = 12 } = {}) {
    const { page: safePage, limit: safeLimit, offset } = normalizeLimits(page, limit);

    if (this.mode === 'postgres') {
      const conditions = [];
      const params = [];
      if (publishedOnly) conditions.push('is_published = TRUE');
      if (q.trim()) {
        params.push(`%${q.trim()}%`);
        const n = params.length;
        conditions.push(`(full_name ILIKE $${n} OR father_name ILIKE $${n} OR operation ILIKE $${n} OR role ILIKE $${n} OR birth_place ILIKE $${n} OR martyrdom_place ILIKE $${n})`);
      }
      if (operation.trim()) {
        params.push(operation.trim());
        conditions.push(`operation = $${params.length}`);
      }
      if (role.trim()) {
        params.push(role.trim());
        conditions.push(`role = $${params.length}`);
      }
      const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
      const countRes = await this.pool.query(`SELECT COUNT(*)::int AS total FROM martyrs ${where}`, params);
      const total = Number(countRes.rows[0].total || 0);
      const listParams = [...params, safeLimit, offset];
      const { rows } = await this.pool.query(
        `SELECT ${MARTYR_SELECT} FROM martyrs ${where} ORDER BY sort_order ASC, martyrdom_date DESC NULLS LAST, id ASC LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
        listParams
      );
      return { items: rows.map(rowToMartyr), total, page: safePage, limit: safeLimit, totalPages: Math.max(1, Math.ceil(total / safeLimit)) };
    }

    let items = [...this.data.martyrs];
    if (publishedOnly) items = items.filter((m) => m.isPublished);
    if (q.trim()) {
      const needle = normalizeText(q);
      items = items.filter((m) => normalizeText([
        m.fullName, m.fatherName, m.operation, m.role, m.birthPlace, m.martyrdomPlace, m.biography,
      ].join(' ')).includes(needle));
    }
    if (operation.trim()) items = items.filter((m) => m.operation === operation.trim());
    if (role.trim()) items = items.filter((m) => m.role === role.trim());
    items.sort((a, b) => (a.sortOrder - b.sortOrder) || String(b.martyrdomDate).localeCompare(String(a.martyrdomDate)) || (a.id - b.id));
    const total = items.length;
    return {
      items: items.slice(offset, offset + safeLimit).map(jsonRowToMartyr),
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    };
  }

  async getAllMartyrs() {
    if (this.mode === 'postgres') {
      const { rows } = await this.pool.query(`SELECT ${MARTYR_SELECT} FROM martyrs ORDER BY sort_order ASC, id ASC`);
      return rows.map(rowToMartyr);
    }
    return [...this.data.martyrs].sort((a, b) => a.id - b.id).map(jsonRowToMartyr);
  }

  async getMartyrBySlug(slug, { publishedOnly = false } = {}) {
    if (this.mode === 'postgres') {
      const { rows } = await this.pool.query(
        `SELECT ${MARTYR_SELECT} FROM martyrs WHERE slug = $1 AND ($2 = FALSE OR is_published = TRUE)`,
        [slug, publishedOnly]
      );
      return rowToMartyr(rows[0]) ? rowToMartyr(rows[0]) : null;
    }
    const found = this.data.martyrs.find((m) => m.slug === slug && (!publishedOnly || m.isPublished));
    return found ? jsonRowToMartyr(found) : null;
  }

  async getMartyrById(id) {
    const safeId = Number(id);
    if (!Number.isInteger(safeId)) return null;
    if (this.mode === 'postgres') {
      const { rows } = await this.pool.query(`SELECT ${MARTYR_SELECT} FROM martyrs WHERE id = $1`, [safeId]);
      return rows[0] ? rowToMartyr(rows[0]) : null;
    }
    const found = this.data.martyrs.find((m) => m.id === safeId);
    return found ? jsonRowToMartyr(found) : null;
  }

  async createMartyr(data) {
    if (this.mode === 'postgres') return this.insertMartyrPostgres(data);
    const now = new Date().toISOString();
    const id = this.data.martyrs.reduce((max, m) => Math.max(max, m.id), 0) + 1;
    const martyr = {
      id,
      slug: data.slug,
      fullName: data.fullName,
      fatherName: data.fatherName || '',
      birthDate: data.birthDate || '',
      birthPlace: data.birthPlace || '',
      martyrdomDate: data.martyrdomDate || '',
      martyrdomPlace: data.martyrdomPlace || '',
      operation: data.operation || '',
      role: data.role || '',
      biography: data.biography || '',
      testament: data.testament || '',
      imageUrl: data.imageUrl || '',
      imageDataBase64: data.imageData ? Buffer.from(data.imageData).toString('base64') : '',
      imageMime: data.imageMime || '',
      testamentDataBase64: data.testamentData ? Buffer.from(data.testamentData).toString('base64') : '',
      testamentMime: data.testamentMime || '',
      testamentFilename: data.testamentFilename || '',
      isPublished: Boolean(data.isPublished),
      sortOrder: Number(data.sortOrder || 0),
      createdAt: now,
      updatedAt: now,
    };
    this.data.martyrs.push(martyr);
    this.persistJson();
    return jsonRowToMartyr(martyr);
  }

  async updateMartyr(id, data) {
    const safeId = Number(id);
    if (this.mode === 'postgres') {
      const imageAction = ['set', 'clear'].includes(data.imageAction) ? data.imageAction : 'keep';
      const testamentAction = ['set', 'clear'].includes(data.testamentAction) ? data.testamentAction : 'keep';
      const { rows } = await this.pool.query(
        `UPDATE martyrs SET
          slug=$1, full_name=$2, father_name=$3, birth_date=$4, birth_place=$5,
          martyrdom_date=$6, martyrdom_place=$7, operation=$8, role=$9,
          biography=$10, testament=$11, image_url=$12, is_published=$13,
          sort_order=$14, updated_at=NOW(),
          image_data = CASE WHEN $16 = 'set' THEN $17 WHEN $16 = 'clear' THEN NULL ELSE image_data END,
          image_mime = CASE WHEN $16 = 'set' THEN $18 WHEN $16 = 'clear' THEN '' ELSE image_mime END,
          testament_data = CASE WHEN $19 = 'set' THEN $20 WHEN $19 = 'clear' THEN NULL ELSE testament_data END,
          testament_mime = CASE WHEN $19 = 'set' THEN $21 WHEN $19 = 'clear' THEN '' ELSE testament_mime END,
          testament_filename = CASE WHEN $19 = 'set' THEN $22 WHEN $19 = 'clear' THEN '' ELSE testament_filename END
         WHERE id=$15 RETURNING *`,
        [
          data.slug, data.fullName, data.fatherName || '', data.birthDate || '', data.birthPlace || '',
          data.martyrdomDate || '', data.martyrdomPlace || '', data.operation || '', data.role || '',
          data.biography || '', data.testament || '', data.imageUrl || '',
          Boolean(data.isPublished), Number(data.sortOrder || 0), safeId,
          imageAction, data.imageData || null, data.imageMime || '',
          testamentAction, data.testamentData || null, data.testamentMime || '', data.testamentFilename || '',
        ]
      );
      return rows[0] ? rowToMartyr(rows[0]) : null;
    }
    const idx = this.data.martyrs.findIndex((m) => m.id === safeId);
    if (idx < 0) return null;
    const current = this.data.martyrs[idx];
    const imageDataBase64 = data.imageAction === 'set'
      ? Buffer.from(data.imageData).toString('base64')
      : data.imageAction === 'clear' ? '' : current.imageDataBase64 || '';
    const imageMime = data.imageAction === 'set'
      ? data.imageMime || ''
      : data.imageAction === 'clear' ? '' : current.imageMime || '';
    const testamentDataBase64 = data.testamentAction === 'set'
      ? Buffer.from(data.testamentData).toString('base64')
      : data.testamentAction === 'clear' ? '' : current.testamentDataBase64 || '';
    const testamentMime = data.testamentAction === 'set'
      ? data.testamentMime || ''
      : data.testamentAction === 'clear' ? '' : current.testamentMime || '';
    const testamentFilename = data.testamentAction === 'set'
      ? data.testamentFilename || ''
      : data.testamentAction === 'clear' ? '' : current.testamentFilename || '';
    this.data.martyrs[idx] = {
      ...current,
      slug: data.slug,
      fullName: data.fullName,
      fatherName: data.fatherName || '',
      birthDate: data.birthDate || '',
      birthPlace: data.birthPlace || '',
      martyrdomDate: data.martyrdomDate || '',
      martyrdomPlace: data.martyrdomPlace || '',
      operation: data.operation || '',
      role: data.role || '',
      biography: data.biography || '',
      testament: data.testament || '',
      imageUrl: data.imageUrl || '',
      imageDataBase64,
      imageMime,
      testamentDataBase64,
      testamentMime,
      testamentFilename,
      isPublished: Boolean(data.isPublished),
      sortOrder: Number(data.sortOrder || 0),
      updatedAt: new Date().toISOString(),
    };
    this.persistJson();
    return jsonRowToMartyr(this.data.martyrs[idx]);
  }

  async deleteMartyr(id) {
    const safeId = Number(id);
    if (this.mode === 'postgres') {
      const res = await this.pool.query('DELETE FROM martyrs WHERE id = $1', [safeId]);
      return res.rowCount > 0;
    }
    const idx = this.data.martyrs.findIndex((m) => m.id === safeId);
    if (idx < 0) return false;
    this.data.martyrs.splice(idx, 1);
    this.persistJson();
    return true;
  }

  async getMartyrImage(slug) {
    if (this.mode === 'postgres') {
      const { rows } = await this.pool.query(
        'SELECT slug, is_published, image_mime, image_data, updated_at FROM martyrs WHERE slug = $1',
        [slug]
      );
      const row = rows[0];
      if (!row || !row.image_data) return null;
      return {
        slug: row.slug,
        isPublished: Boolean(row.is_published),
        mime: row.image_mime || 'image/jpeg',
        buffer: Buffer.isBuffer(row.image_data) ? row.image_data : Buffer.from(row.image_data),
        updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : '',
      };
    }
    const found = this.data.martyrs.find((m) => m.slug === slug);
    if (!found || !found.imageDataBase64) return null;
    return {
      slug: found.slug,
      isPublished: Boolean(found.isPublished),
      mime: found.imageMime || 'image/jpeg',
      buffer: Buffer.from(found.imageDataBase64, 'base64'),
      updatedAt: found.updatedAt || '',
    };
  }

  async getTestamentFile(slug) {
    if (this.mode === 'postgres') {
      const { rows } = await this.pool.query(
        'SELECT slug, is_published, testament_mime, testament_filename, testament_data, updated_at FROM martyrs WHERE slug = $1',
        [slug]
      );
      const row = rows[0];
      if (!row || !row.testament_data) return null;
      return {
        slug: row.slug,
        isPublished: Boolean(row.is_published),
        mime: row.testament_mime || 'application/pdf',
        filename: row.testament_filename || '',
        buffer: Buffer.isBuffer(row.testament_data) ? row.testament_data : Buffer.from(row.testament_data),
        updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : '',
      };
    }
    const found = this.data.martyrs.find((m) => m.slug === slug);
    if (!found || !found.testamentDataBase64) return null;
    return {
      slug: found.slug,
      isPublished: Boolean(found.isPublished),
      mime: found.testamentMime || 'application/pdf',
      filename: found.testamentFilename || '',
      buffer: Buffer.from(found.testamentDataBase64, 'base64'),
      updatedAt: found.updatedAt || '',
    };
  }

  async getFilterOptions({ publishedOnly = true } = {}) {
    if (this.mode === 'postgres') {
      const pub = publishedOnly ? 'WHERE is_published = TRUE' : '';
      const ops = await this.pool.query(`SELECT DISTINCT operation FROM martyrs ${pub} AND operation <> '' ORDER BY operation`);
      const roles = await this.pool.query(`SELECT DISTINCT role FROM martyrs ${pub} AND role <> '' ORDER BY role`);
      return {
        operations: ops.rows.map((r) => r.operation),
        roles: roles.rows.map((r) => r.role),
      };
    }
    const source = publishedOnly ? this.data.martyrs.filter((m) => m.isPublished) : this.data.martyrs;
    return {
      operations: [...new Set(source.map((m) => m.operation).filter(Boolean))].sort(),
      roles: [...new Set(source.map((m) => m.role).filter(Boolean))].sort(),
    };
  }

  async getStats() {
    if (this.mode === 'postgres') {
      const res = await this.pool.query(`
        SELECT
          COUNT(*)::int AS total_martyrs,
          COUNT(*) FILTER (WHERE is_published)::int AS published_martyrs
        FROM martyrs
      `);
      const users = await this.pool.query('SELECT COUNT(*)::int AS total_users FROM users');
      const audit = await this.pool.query('SELECT COUNT(*)::int AS total_audit FROM audit_logs');
      return {
        totalMartyrs: Number(res.rows[0].total_martyrs || 0),
        publishedMartyrs: Number(res.rows[0].published_martyrs || 0),
        totalUsers: Number(users.rows[0].total_users || 0),
        totalAudit: Number(audit.rows[0].total_audit || 0),
      };
    }
    return {
      totalMartyrs: this.data.martyrs.length,
      publishedMartyrs: this.data.martyrs.filter((m) => m.isPublished).length,
      totalUsers: this.data.users.length,
      totalAudit: this.data.audit.length,
    };
  }

  // ---------- Users ----------

  async findUserByUsername(username) {
    const needle = String(username || '').trim().toLowerCase();
    if (!needle) return null;
    if (this.mode === 'postgres') {
      const { rows } = await this.pool.query(
        'SELECT * FROM users WHERE LOWER(username) = $1 LIMIT 1',
        [needle]
      );
      return rows[0] ? rowToUser(rows[0], { withSecrets: true }) : null;
    }
    const found = this.data.users.find((u) => u.username.toLowerCase() === needle);
    return found ? { ...found } : null;
  }

  async findUserById(id) {
    const safeId = Number(id);
    if (this.mode === 'postgres') {
      const { rows } = await this.pool.query('SELECT * FROM users WHERE id = $1 LIMIT 1', [safeId]);
      return rows[0] ? rowToUser(rows[0], { withSecrets: true }) : null;
    }
    const found = this.data.users.find((u) => u.id === safeId);
    return found ? { ...found } : null;
  }

  async listUsers() {
    if (this.mode === 'postgres') {
      const { rows } = await this.pool.query('SELECT * FROM users ORDER BY id ASC');
      return rows.map((r) => rowToUser(r));
    }
    return [...this.data.users].sort((a, b) => a.id - b.id).map((u) => {
      const { passwordHash, passwordSalt, ...safe } = u;
      void passwordHash; void passwordSalt;
      return { ...safe };
    });
  }

  async createUser({ username, displayName, passwordHash, passwordSalt }) {
    if (this.mode === 'postgres') {
      const { rows } = await this.pool.query(
        `INSERT INTO users (username, display_name, password_hash, password_salt, role, is_active)
         VALUES ($1,$2,$3,$4,'admin',TRUE) RETURNING *`,
        [username, displayName || username, passwordHash, passwordSalt]
      );
      return rowToUser(rows[0]);
    }
    const now = new Date().toISOString();
    const id = this.data.users.reduce((max, u) => Math.max(max, u.id), 0) + 1;
    const user = {
      id,
      username: String(username).toLowerCase(),
      displayName: displayName || username,
      passwordHash,
      passwordSalt,
      role: 'admin',
      isActive: true,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: '',
    };
    this.data.users.push(user);
    this.persistJson();
    const { passwordHash: _h, passwordSalt: _s, ...safe } = user;
    void _h; void _s;
    return safe;
  }

  async updateUserPassword(id, passwordHash, passwordSalt) {
    const safeId = Number(id);
    if (this.mode === 'postgres') {
      const res = await this.pool.query(
        'UPDATE users SET password_hash=$1, password_salt=$2, updated_at=NOW() WHERE id=$3',
        [passwordHash, passwordSalt, safeId]
      );
      return res.rowCount > 0;
    }
    const user = this.data.users.find((u) => u.id === safeId);
    if (!user) return false;
    user.passwordHash = passwordHash;
    user.passwordSalt = passwordSalt;
    user.updatedAt = new Date().toISOString();
    this.persistJson();
    return true;
  }

  async updateUserProfile(id, { displayName }) {
    const safeId = Number(id);
    if (this.mode === 'postgres') {
      const res = await this.pool.query(
        'UPDATE users SET display_name=$1, updated_at=NOW() WHERE id=$2',
        [displayName, safeId]
      );
      return res.rowCount > 0;
    }
    const user = this.data.users.find((u) => u.id === safeId);
    if (!user) return false;
    user.displayName = displayName;
    user.updatedAt = new Date().toISOString();
    this.persistJson();
    return true;
  }

  async setUserActive(id, isActive) {
    const safeId = Number(id);
    if (this.mode === 'postgres') {
      const res = await this.pool.query(
        'UPDATE users SET is_active=$1, updated_at=NOW() WHERE id=$2',
        [Boolean(isActive), safeId]
      );
      return res.rowCount > 0;
    }
    const user = this.data.users.find((u) => u.id === safeId);
    if (!user) return false;
    user.isActive = Boolean(isActive);
    user.updatedAt = new Date().toISOString();
    this.persistJson();
    return true;
  }

  async deleteUser(id) {
    const safeId = Number(id);
    if (this.mode === 'postgres') {
      const res = await this.pool.query('DELETE FROM users WHERE id = $1', [safeId]);
      return res.rowCount > 0;
    }
    const idx = this.data.users.findIndex((u) => u.id === safeId);
    if (idx < 0) return false;
    this.data.users.splice(idx, 1);
    this.persistJson();
    return true;
  }

  async touchLastLogin(id) {
    const safeId = Number(id);
    if (this.mode === 'postgres') {
      await this.pool.query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [safeId]);
      return;
    }
    const user = this.data.users.find((u) => u.id === safeId);
    if (user) {
      user.lastLoginAt = new Date().toISOString();
      this.persistJson();
    }
  }

  // ---------- Audit ----------

  async addAudit({ userId = null, username = '', action, details = '', ip = '' }) {
    try {
      if (this.mode === 'postgres') {
        await this.pool.query(
          'INSERT INTO audit_logs (user_id, username, action, details, ip) VALUES ($1,$2,$3,$4,$5)',
          [userId ? Number(userId) : null, String(username || '').slice(0, 80), String(action).slice(0, 80), String(details || '').slice(0, 500), String(ip || '').slice(0, 64)]
        );
        return;
      }
      const id = this.data.audit.reduce((max, a) => Math.max(max, a.id), 0) + 1;
      this.data.audit.push({
        id,
        userId: userId ? Number(userId) : null,
        username: String(username || ''),
        action: String(action || ''),
        details: String(details || ''),
        ip: String(ip || ''),
        createdAt: new Date().toISOString(),
      });
      if (this.data.audit.length > 1000) this.data.audit = this.data.audit.slice(-1000);
      this.persistJson();
    } catch (err) {
      console.error('[store] audit failed:', err.message);
    }
  }

  async listAudit(limit = 100) {
    const safeLimit = Math.min(200, Math.max(1, Number(limit) || 100));
    if (this.mode === 'postgres') {
      const { rows } = await this.pool.query('SELECT * FROM audit_logs ORDER BY id DESC LIMIT $1', [safeLimit]);
      return rows.map(rowToAudit);
    }
    return [...this.data.audit].sort((a, b) => b.id - a.id).slice(0, safeLimit).map((a) => ({ ...a }));
  }

  async close() {
    if (this.pool) {
      try { await this.pool.end(); } catch { /* ignore */ }
    }
  }
}

const store = new Store();
module.exports = store;
module.exports.Store = Store;
