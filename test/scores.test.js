'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp, maxScoreFor } = require('../server/app');

async function boot(opts = {}) {
  let clock = 1_000_000;
  const app = createApp({ dbPath: ':memory:', basePath: '/dupla01/', now: () => clock, ...opts });
  const server = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  const url = `http://127.0.0.1:${server.address().port}/dupla01`;
  const api = async (method, p, body, raw) => {
    const res = await fetch(url + p, {
      method,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : {},
      body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
    let json = null;
    try { json = await res.json(); } catch { /* sem corpo */ }
    return { status: res.status, json, res };
  };
  const session = async (nickname) => (await api('POST', '/api/session', { nickname })).json.token;
  // Partida completa: inicia sessao, deixa o tempo passar e envia o score final.
  const play = async (nickname, score, advanceMs = 60_000) => {
    const token = await session(nickname);
    clock += advanceMs;
    return api('POST', '/api/scores', { token, score, final: true });
  };
  return {
    api, session, play, url, db: app.locals.db,
    advance: (ms) => { clock += ms; },
    close: () => new Promise((r) => server.close(() => { app.locals.db.close(); r(); })),
  };
}

test('exige apelido valido ao iniciar a partida (trim, 3-12, caracteres seguros): 400/422', async () => {
  const t = await boot();
  try {
    assert.equal((await t.api('POST', '/api/session', {})).status, 400);
    assert.equal((await t.api('POST', '/api/session', { nickname: 42 })).status, 400);
    assert.equal((await t.api('POST', '/api/session', undefined, '{oops')).status, 400);
    for (const bad of ['ab', '  ab  ', 'a'.repeat(13), '<script>', 'ok\nnome', '            ']) {
      assert.equal((await t.api('POST', '/api/session', { nickname: bad })).status, 422, bad);
    }
    const ok = await t.api('POST', '/api/session', { nickname: '  Luke  ' });
    assert.equal(ok.status, 201);
    assert.equal(ok.json.nickname, 'Luke');
    assert.ok(ok.json.token);
    assert.equal((await t.api('POST', '/api/session', { nickname: 'a'.repeat(12) })).status, 201);
  } finally { await t.close(); }
});

test('valida score: 400 para tipo errado, 422 para valor invalido', async () => {
  const t = await boot();
  try {
    const token = await t.session('Leia');
    assert.equal((await t.api('POST', '/api/scores', { token, score: '10' })).status, 400);
    assert.equal((await t.api('POST', '/api/scores', { score: 1 })).status, 400);
    assert.equal((await t.api('POST', '/api/scores', { token, score: 1, final: 'sim' })).status, 400);
    assert.equal((await t.api('POST', '/api/scores', undefined, '{oops')).status, 400);
    assert.equal((await t.api('POST', '/api/scores', { token, score: -1 })).status, 422);
    assert.equal((await t.api('POST', '/api/scores', { token, score: 1.5 })).status, 422);
  } finally { await t.close(); }
});

test('rejeita token invalido, sessao encerrada e score inconsistente com o tempo', async () => {
  const t = await boot();
  try {
    assert.equal((await t.api('POST', '/api/scores', { token: 'x', score: 1 })).status, 422);

    const token = await t.session('Han Solo');
    t.advance(1000);
    const limit = maxScoreFor(1000);
    assert.equal((await t.api('POST', '/api/scores', { token, score: limit + 1 })).status, 422);
    assert.equal((await t.api('POST', '/api/scores', { token, score: limit, final: true })).status, 201);
    assert.equal((await t.api('POST', '/api/scores', { token, score: 0, final: true })).status, 422);
  } finally { await t.close(); }
});

test('checkpoints por onda atualizam a mesma partida (uma linha) e o final fecha a sessao', async () => {
  const t = await boot();
  try {
    const token = await t.session('Chewie');
    t.advance(30_000);
    assert.equal((await t.api('POST', '/api/scores', { token, score: 120 })).status, 201); // onda 1
    t.advance(30_000);
    assert.equal((await t.api('POST', '/api/scores', { token, score: 400 })).status, 201); // onda 2
    t.advance(10_000);
    const fin = await t.api('POST', '/api/scores', { token, score: 450, final: true }); // morreu
    assert.equal(fin.status, 201);
    assert.equal(fin.json.score, 450);
    assert.equal(t.db.prepare('SELECT COUNT(*) AS n FROM scores').get().n, 1);
    assert.equal((await t.api('GET', '/api/scores')).json[0].score, 450);
    assert.equal((await t.api('POST', '/api/scores', { token, score: 460 })).status, 422);
  } finally { await t.close(); }
});

test('um score menor nao sobrescreve o maior da mesma partida', async () => {
  const t = await boot();
  try {
    const token = await t.session('Lando');
    t.advance(60_000);
    await t.api('POST', '/api/scores', { token, score: 300 });
    const r = await t.api('POST', '/api/scores', { token, score: 100, final: true });
    assert.equal(r.json.score, 300);
  } finally { await t.close(); }
});

test('guarda varias partidas do mesmo apelido e o Top 10 mostra o melhor de cada', async () => {
  const t = await boot();
  try {
    await t.play('Yoda', 100);
    await t.play('Yoda', 500);
    await t.play('yoda', 300); // mesmo apelido, caixa diferente
    await t.play('Vader', 400);

    const total = t.db.prepare('SELECT COUNT(*) AS n FROM scores').get().n;
    assert.equal(total, 4); // nenhuma partida foi descartada

    const top = (await t.api('GET', '/api/scores')).json;
    assert.deepEqual(top.map((r) => [r.nickname, r.score]), [['Yoda', 500], ['Vader', 400]]);
    assert.deepEqual(top.map((r) => r.rank), [1, 2]);
  } finally { await t.close(); }
});

test('Top 10 limita a 10 apelidos e ordena do maior para o menor', async () => {
  const t = await boot({ rateLimit: { scoreMax: 100, sessionMax: 100 } });
  try {
    for (let i = 1; i <= 12; i++) await t.play(`Pilot${String(i).padStart(2, '0')}`, i * 10);
    const top = (await t.api('GET', '/api/scores')).json;
    assert.equal(top.length, 10);
    assert.equal(top[0].score, 120);
    assert.equal(top[9].score, 30);
    for (let i = 1; i < top.length; i++) assert.ok(top[i - 1].score >= top[i].score);
  } finally { await t.close(); }
});

test('persistencia: scores sobrevivem a reabertura do arquivo SQLite (WAL)', async () => {
  const os = require('node:os');
  const fs = require('node:fs');
  const path = require('node:path');
  const { openDb } = require('../server/db');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'scores-'));
  const file = path.join(dir, 'scores.db');
  const t = await boot({ dbPath: file });
  try {
    await t.play('Rex', 10);
    assert.equal(t.db.prepare('PRAGMA journal_mode').get().journal_mode, 'wal');
  } finally { await t.close(); }
  const db = openDb(file);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM scores').get().n, 1);
  db.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

test('rate limiting retorna 429 com Retry-After', async () => {
  const t = await boot({ rateLimit: { sessionMax: 2 } });
  try {
    const send = () => t.api('POST', '/api/session', { nickname: 'ab' });
    assert.equal((await send()).status, 422);
    assert.equal((await send()).status, 422);
    const r = await send();
    assert.equal(r.status, 429);
    assert.ok(r.res.headers.get('retry-after'));
  } finally { await t.close(); }
});

test('serve frontend sob BASE_PATH e redireciona sem barra final', async () => {
  const t = await boot();
  try {
    const page = await fetch(t.url + '/');
    assert.equal(page.status, 200);
    assert.match(await page.text(), /Deploy Wars: A Amea/);
    const redir = await fetch(t.url, { redirect: 'manual' });
    assert.equal(redir.status, 301);
    assert.equal((await t.api('GET', '/api/nada')).status, 404);
  } finally { await t.close(); }
});
