const crypto = require('crypto');
const path = require('path');

const rootDir = path.join(__dirname, '..');
const isProduction = process.env.NODE_ENV === 'production';

let sessionSecret = process.env.SESSION_SECRET || '';
if (!sessionSecret || sessionSecret.length < 32) {
  sessionSecret = crypto.randomBytes(48).toString('hex');
  console.warn(
    '[config] SESSION_SECRET تنظیم نشده یا کوتاه است؛ یک راز امن موقت ساخته شد. ' +
      'برای پایدار ماندن لاگین‌ها بعد از ری‌استارت، در production حتماً SESSION_SECRET بگذارید.'
  );
}

const rawDataFile = process.env.DATA_FILE || path.join(rootDir, 'data', 'store.json');
const dataFile = path.isAbsolute(rawDataFile) ? rawDataFile : path.join(rootDir, rawDataFile);

module.exports = {
  rootDir,
  isProduction,
  port: Number.parseInt(process.env.PORT || '3000', 10) || 3000,
  host: process.env.HOST || '0.0.0.0',
  databaseUrl: (process.env.DATABASE_URL || '').trim(),
  sessionSecret,
  adminUsername: (process.env.ADMIN_USERNAME || 'admin').trim() || 'admin',
  adminPassword: process.env.ADMIN_PASSWORD || '',
  dataFile,
};
