// نگه‌داشتن سرویس رایگان Render بیدار:
// هر ۵ دقیقه به آدرس عمومی خود سایت (RENDER_EXTERNAL_URL) ریکوئست می‌فرستد.
// ریکوئست به localhost از پراکسی Render رد نمی‌شود و در تایمر خواب حساب نمی‌آید.
// /healthz عمداً به دیتابیس وصل نمی‌شود تا سهمیه Neon بی‌خودی مصرف نشود.

function startKeepAwake() {
  if (process.env.KEEP_AWAKE === 'false' || process.env.KEEP_AWAKE === '0') {
    console.log('[keep-awake] غیرفعال است (KEEP_AWAKE=false)');
    return null;
  }

  const overrideUrl = (process.env.KEEP_AWAKE_URL || '').trim();
  const baseUrl = (overrideUrl || process.env.RENDER_EXTERNAL_URL || '').trim();
  if (!baseUrl) {
    console.log('[keep-awake] RENDER_EXTERNAL_URL یافت نشد؛ روی محیط محلی غیرفعال است.');
    return null;
  }

  let target;
  try {
    target = new URL('/healthz', baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`);
  } catch {
    console.warn('[keep-awake] آدرس عمومی معتبر نیست؛ غیرفعال شد:', baseUrl);
    return null;
  }
  if (!['http:', 'https:'].includes(target.protocol)) {
    console.warn('[keep-awake] پروتکل آدرس عمومی معتبر نیست؛ غیرفعال شد.');
    return null;
  }

  let intervalMs = Number.parseInt(process.env.KEEP_AWAKE_INTERVAL_MS || '300000', 10);
  if (!Number.isFinite(intervalMs)) intervalMs = 300000;
  intervalMs = Math.min(14 * 60 * 1000, Math.max(60 * 1000, intervalMs));

  let timer = null;
  let failureLogged = false;
  let successCount = 0;

  const schedule = (delayMs) => {
    timer = setTimeout(ping, delayMs);
    if (typeof timer.unref === 'function') timer.unref();
  };

  const ping = async () => {
    try {
      const res = await fetch(target, {
        signal: AbortSignal.timeout(10000),
        headers: { 'user-agent': 'bahabad-martyrs-keep-awake/1.0' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      successCount += 1;
      if (failureLogged) {
        console.log('[keep-awake] اتصال برقرار شد.');
        failureLogged = false;
      } else if (successCount === 1 || successCount % 12 === 0) {
        console.log(`[keep-awake] OK -> ${res.status} (${new Date().toISOString()})`);
      }
      schedule(intervalMs);
    } catch (err) {
      if (!failureLogged) {
        console.warn('[keep-awake] خطا در پینگ، ۲۰ ثانیه بعد تلاش مجدد:', err.message);
        failureLogged = true;
      }
      schedule(20 * 1000);
    }
  };

  schedule(20 * 1000);
  console.log(`[keep-awake] فعال شد: هر ${Math.round(intervalMs / 1000)} ثانیه -> ${target.href}`);

  const stop = () => { if (timer) clearTimeout(timer); };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
  return { stop, target: target.href, intervalMs };
}

module.exports = { startKeepAwake };
