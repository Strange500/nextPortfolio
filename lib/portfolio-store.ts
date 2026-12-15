import { mkdirSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

let database: DatabaseSync | undefined
let lastCleanup = ''

export function stateDirectory() {
  const directory = process.env.PORTFOLIO_STATE_DIR || process.env.STATE_DIRECTORY
  return directory && isAbsolute(directory) ? directory : null
}

export function getStore() {
  const directory = stateDirectory()
  if (!directory) return null
  if (database) return database

  mkdirSync(directory, { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(join(directory, 'portfolio.sqlite3'))
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS deployment (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      revision TEXT NOT NULL,
      deployed_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS traffic (
      day TEXT NOT NULL,
      path TEXT NOT NULL,
      source TEXT NOT NULL,
      views INTEGER NOT NULL DEFAULT 0,
      reads INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (day, path, source)
    );
    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      path TEXT NOT NULL,
      author TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL,
      approved INTEGER NOT NULL DEFAULT 0 CHECK (approved IN (0, 1))
    );
    CREATE INDEX IF NOT EXISTS comments_by_article
      ON comments (path, approved, id);
  `)
  database = db
  return db
}

function revision() {
  const value = process.env.PORTFOLIO_REVISION
  return value && /^[a-f0-9]{40}$/.test(value) ? value : null
}

export function recordDeployment() {
  const commit = revision()
  if (!commit) return
  getStore()?.prepare(`
    INSERT INTO deployment (id, revision, deployed_at) VALUES (1, ?, ?)
    ON CONFLICT(id) DO UPDATE SET revision = excluded.revision,
      deployed_at = excluded.deployed_at
    WHERE deployment.revision != excluded.revision
  `).run(commit, new Date().toISOString())
}

export function getDeployment() {
  const commit = revision()
  if (!commit) return null
  const row = getStore()?.prepare(
    'SELECT deployed_at FROM deployment WHERE revision = ?'
  ).get(commit)
  return typeof row?.deployed_at === 'string'
    ? { revision: commit, deployedAt: row.deployed_at }
    : null
}

export function recordTraffic(path: string, event: 'view' | 'read', source: string) {
  const db = getStore()
  if (!db) return
  const now = new Date()
  const day = now.toISOString().slice(0, 10)
  if (lastCleanup !== day) {
    now.setUTCDate(now.getUTCDate() - 89)
    db.prepare('DELETE FROM traffic WHERE day < ?').run(now.toISOString().slice(0, 10))
    lastCleanup = day
  }
  db.prepare(`
    INSERT INTO traffic (day, path, source, views, reads) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(day, path, source) DO UPDATE
    SET views = views + excluded.views, reads = reads + excluded.reads
  `).run(day, path, source, Number(event === 'view'), Number(event === 'read'))
}

export type Comment = {
  id: number
  path: string
  author: string
  body: string
  created_at: string
  approved: number
}

export function publicComments(path: string) {
  return getStore()?.prepare(`
    SELECT id, author, body, created_at FROM comments
    WHERE path = ? AND approved = 1 ORDER BY id DESC LIMIT 100
  `).all(path) as Pick<Comment, 'id' | 'author' | 'body' | 'created_at'>[] | undefined
}

export function submitComment(path: string, author: string, body: string) {
  const db = getStore()
  if (!db) return false
  const now = new Date()
  const since = new Date(now.getTime() - 60_000).toISOString()
  // Bound anonymous submissions without collecting IP addresses.
  const result = db.prepare(`
    INSERT INTO comments (path, author, body, created_at)
    SELECT ?, ?, ?, ?
    WHERE (SELECT COUNT(*) FROM comments WHERE approved = 0) < 200
      AND (SELECT COUNT(*) FROM comments WHERE path = ? AND created_at >= ?) < 5
      AND NOT EXISTS (
        SELECT 1 FROM comments WHERE path = ? AND author = ? AND body = ?
      )
  `).run(path, author, body, now.toISOString(), path, since, path, author, body)
  return Number(result.changes) === 1
}
