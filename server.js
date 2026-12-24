const config = require('./src/config');
const store = require('./src/store');
const createApp = require('./src/app');
const { startKeepAwake } = require('./src/keepAwake');

async function main() {
  await store.init();
  const app = createApp();
  const server = app.listen(config.port, config.host, () => {
    console.log(`[server] Bahabad Martyrs listening on http://${config.host}:${config.port} (env=${config.isProduction ? 'production' : 'development'}, db=${store.mode})`);
  });

  const keepAwake = startKeepAwake();

  const shutdown = async (signal) => {
    console.log(`[server] ${signal} received, shutting down...`);
    if (keepAwake && typeof keepAwake.stop === 'function') keepAwake.stop();
    server.close(async () => {
      await store.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

main().catch((err) => {
  console.error('[server] fatal startup error:', err && err.stack ? err.stack : err);
  process.exit(1);
});
