import initSqlJs from 'sql.js'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.join(__dirname, '..', 'data')
fs.mkdirSync(dataDir, { recursive: true })
const DB_PATH = path.join(dataDir, 'ideahub.db')

let db

function save() {
  const data = db.export()
  fs.writeFileSync(DB_PATH, Buffer.from(data))
}

export async function initDb() {
  const SQL = await initSqlJs()
  if (fs.existsSync(DB_PATH)) {
    const buf = fs.readFileSync(DB_PATH)
    db = new SQL.Database(buf)
  } else {
    db = new SQL.Database()
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      username      TEXT    NOT NULL UNIQUE,
      email         TEXT    NOT NULL UNIQUE,
      password_hash TEXT    NOT NULL,
      full_name     TEXT    NOT NULL DEFAULT '',
      bio           TEXT    NOT NULL DEFAULT '',
      avatar_url    TEXT    NOT NULL DEFAULT '',
      role          TEXT    NOT NULL DEFAULT 'member' CHECK (role IN ('member','admin')),
      created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ideas (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id          INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title            TEXT    NOT NULL,
      description      TEXT    NOT NULL,
      category         TEXT    NOT NULL DEFAULT 'general',
      status           TEXT    NOT NULL DEFAULT 'pending'
                       CHECK (status IN ('pending','approved','rejected','archived')),
      is_featured      INTEGER NOT NULL DEFAULT 0,
      rejection_reason TEXT,
      created_at       TEXT    NOT NULL DEFAULT (datetime('now')),
      published_at     TEXT,
      updated_at       TEXT
    );

    CREATE TABLE IF NOT EXISTS votes (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      idea_id    INTEGER NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
      created_at TEXT    NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, idea_id)
    );

    CREATE TABLE IF NOT EXISTS comments (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      idea_id    INTEGER NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
      content    TEXT    NOT NULL,
      created_at TEXT    NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_ideas_status   ON ideas(status);
    CREATE INDEX IF NOT EXISTS idx_ideas_user     ON ideas(user_id);
    CREATE INDEX IF NOT EXISTS idx_votes_idea     ON votes(idea_id);
    CREATE INDEX IF NOT EXISTS idx_comments_idea  ON comments(idea_id);
  `)
  save()
  return db
}

export function getDb() {
  if (!db) throw new Error('Database not initialized. Call initDb() first.')
  return db
}

export function persist() {
  save()
}

export function queryAll(sql, params = []) {
  const stmt = db.prepare(sql)
  if (params.length) stmt.bind(params)
  const rows = []
  while (stmt.step()) rows.push(stmt.getAsObject())
  stmt.free()
  return rows
}

export function queryOne(sql, params = []) {
  const stmt = db.prepare(sql)
  if (params.length) stmt.bind(params)
  let row = null
  if (stmt.step()) row = stmt.getAsObject()
  stmt.free()
  return row
}

export function run(sql, params = []) {
  db.run(sql, params)
  save()
  const lastId = queryOne('SELECT last_insert_rowid() AS id').id
  return { lastInsertRowid: lastId }
}
