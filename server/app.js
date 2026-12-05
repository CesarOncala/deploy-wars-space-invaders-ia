'use strict';
const crypto = require('node:crypto');
const path = require('node:path');
const express = require('express');
const { openDb } = require('./db');
const { createRateLimiter } = require('./rateLimit');

// Regras de pontuacao consistentes com o cliente (public/js/game.js).
const MAX_POINTS_PER_SECOND = 200; // limite superior generoso de pontos por segundo de partida
const SCORE_SLACK = 100;
const MAX_SCORE = 10_000_000;
const SESSION_TTL_MS = 2 * 60 * 60 * 1000;
const NICK_MIN = 3;
const NICK_MAX = 12;
const NICK_RE = /^[\p{L}\p{N}_\-. ]+$/u;

function normalizeBase(p) {
  let b = String(p || '/').trim();
  if (!b.startsWith('/')) b = '/' + b;
  b = b.replace(/\/+$/, '');
  return b; // '' para raiz
}

function validateNickname(raw) {
  const nick = String(raw).normalize('NFC').trim();
  if (nick.length < NICK_MIN || nick.length > NICK_MAX) {
    return { error: `Apelido deve ter de ${NICK_MIN} a ${NICK_MAX} caracteres.` };
  }
  if (!NICK_RE.test(nick)) {
    return { error: 'Apelido so pode ter letras, numeros, espaco, "_", "-" e ".".' };
  }
  return { nick };
}

function maxScoreFor(elapsedMs) {
  return Math.min(MAX_SCORE, Math.floor((elapsedMs / 1000) * MAX_POINTS_PER_SECOND) + SCORE_SLACK);
}

function createApp(opts = {}) {
  const dataDir = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
  const dbPath = opts.dbPath || process.env.DB_PATH || path.join(dataDir, 'scores.db');
  const base = normalizeBase(opts.basePath ?? process.env.BASE_PATH);
  const now = opts.now || Date.now;
  const db = opts.db || openDb(dbPath);
  const rl = Object.assign(
    { sessionMax: 30, scoreMax: 30, readMax: 120, windowMs: 60_000 },
    opts.rateLimit
  );

  const stmts = {
    insertSession: db.prepare('INSERT INTO sessions (token, created_at, nickname) VALUES (?, ?, ?)'),
    purgeSessions: db.prepare('DELETE FROM sessions WHERE created_at < ?'),
    getSession: db.prepare('SELECT token, created_at, used, nickname FROM sessions WHERE token = ?'),
    useSession: db.prepare('UPDATE sessions SET used = 1 WHERE token = ? AND used = 0'),
    getScoreBySession: db.prepare('SELECT id, score FROM scores WHERE session_token = ?'),
    updateScore: db.prepare('UPDATE scores SET score = ? WHERE id = ?'),
    insertScore: db.prepare(
      'INSERT INTO scores (nickname, nickname_key, score, session_token, created_at) VALUES (?, ?, ?, ?, ?)'
    ),
    top: db.prepare(`
      SELECT nickname, MAX(score) AS score, created_at
      FROM scores
      GROUP BY nickname_key
      ORDER BY score DESC, created_at ASC
      LIMIT 10`),
  };

  const router = express.Router();
  router.use(express.json({ limit: '1kb' }));

  router.get('/api/health', (_req, res) => res.json({ ok: true }));

  // Inicia uma partida: exige o apelido e devolve o token da partida.
  router.post('/api/session', createRateLimiter({ windowMs: rl.windowMs, max: rl.sessionMax }), (req, res) => {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body) || typeof body.nickname !== 'string') {
      return res.status(400).json({ error: 'Campo obrigatorio: nickname (string).' });
    }
    const nv = validateNickname(body.nickname);
    if (nv.error) return res.status(422).json({ error: nv.error });
    const t = now();
    stmts.purgeSessions.run(t - 24 * 60 * 60 * 1000);
    const token = crypto.randomBytes(24).toString('hex');
    stmts.insertSession.run(token, t, nv.nick);
    res.status(201).json({ token, nickname: nv.nick });
  });

  router.get('/api/scores', createRateLimiter({ windowMs: rl.windowMs, max: rl.readMax }), (_req, res) => {
    const rows = stmts.top.all().map((r, i) => ({ rank: i + 1, nickname: r.nickname, score: r.score }));
    res.set('Cache-Control', 'no-store');
    res.json(rows);
  });

  // Grava o score da partida. Pode ser chamado varias vezes (a cada onda) com final=false;
  // a ultima chamada (fim de jogo) usa final=true e fecha a sessao. Cada partida e uma linha.
  router.post('/api/scores', createRateLimiter({ windowMs: rl.windowMs, max: rl.scoreMax }), (req, res) => {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({ error: 'Corpo JSON invalido.' });
    }
    const { token, score, final } = body;
    if (typeof token !== 'string' || typeof score !== 'number' || (final !== undefined && typeof final !== 'boolean')) {
      return res.status(400).json({ error: 'Campos obrigatorios: token (string), score (number); final (boolean) opcional.' });
    }
    if (!Number.isInteger(score) || score < 0) {
      return res.status(422).json({ error: 'Score deve ser um inteiro nao negativo.' });
    }

    const session = stmts.getSession.get(token);
    if (!session || session.used || !session.nickname) {
      return res.status(422).json({ error: 'Sessao de partida invalida ou ja encerrada.' });
    }
    const elapsed = now() - session.created_at;
    if (elapsed > SESSION_TTL_MS) {
      return res.status(422).json({ error: 'Sessao de partida expirada.' });
    }
    if (score > maxScoreFor(elapsed)) {
      return res.status(422).json({ error: 'Score inconsistente com a duracao da partida.' });
    }

    let saved = score;
    db.exec('BEGIN IMMEDIATE');
    try {
      const row = stmts.getScoreBySession.get(token);
      if (row) {
        saved = Math.max(row.score, score);
        if (saved !== row.score) stmts.updateScore.run(saved, row.id);
      } else {
        stmts.insertScore.run(session.nickname, session.nickname.toLowerCase(), score, token, now());
      }
      if (final === true) stmts.useSession.run(token);
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
    res.status(201).json({ ok: true, nickname: session.nickname, score: saved, final: final === true });
  });
  router.get('/vendor/pixi.min.js', (_req, res) => {
    res.sendFile(path.join(__dirname, '..', 'node_modules', 'pixi.js', 'dist', 'pixi.min.js'));
  });
  router.use(express.static(path.join(__dirname, '..', 'public')));

  router.use('/api', (_req, res) => res.status(404).json({ error: 'Nao encontrado.' }));

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 'loopback');
  app.use((_req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Referrer-Policy', 'same-origin');
    next();
  });
  if (base) {
    // /duplaNN -> /duplaNN/ (necessario para os caminhos relativos ./assets e ./api)
    app.use((req, res, next) => (req.path === base ? res.redirect(301, base + '/') : next()));
  }
  app.use(base || '/', router);

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
      return res.status(400).json({ error: 'Corpo JSON invalido.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Erro interno.' });
  });

  app.locals.db = db;
  return app;
}

module.exports = { createApp, normalizeBase, maxScoreFor, MAX_POINTS_PER_SECOND, SCORE_SLACK };
