'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

function openDb(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS sessions (
      token      TEXT PRIMARY KEY,
      created_at INTEGER NOT NULL,
      used       INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS scores (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      nickname      TEXT NOT NULL,
      nickname_key  TEXT NOT NULL,
      score         INTEGER NOT NULL CHECK (score >= 0),
      session_token TEXT UNIQUE,
      created_at    INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_scores_key_score ON scores (nickname_key, score DESC);
  `);
  // Migracao: bancos criados antes de o apelido ser ligado a sessao.
  const cols = db.prepare('PRAGMA table_info(sessions)').all().map((c) => c.name);
  if (!cols.includes('nickname')) db.exec('ALTER TABLE sessions ADD COLUMN nickname TEXT');
  return db;
}

module.exports = { openDb };
