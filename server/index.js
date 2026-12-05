'use strict';
const { createApp, normalizeBase } = require('./app');

const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || '0.0.0.0';
const app = createApp();
const server = app.listen(port, host, () => {
  console.log(`START() WARS rodando em http://${host}:${port}${normalizeBase(process.env.BASE_PATH)}/`);
});

function shutdown() {
  server.close(() => {
    try { app.locals.db.close(); } catch { /* ignore */ }
    process.exit(0);
  });
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
