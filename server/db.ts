import crypto from 'node:crypto';
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

export const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export const db = new Database(path.resolve(DATA_DIR, 'app.db'));

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

db.exec(`
  CREATE TABLE IF NOT EXISTS creators (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL DEFAULT '',
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL DEFAULT '',
    welcome_status TEXT,
    welcome_notice TEXT,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS auth_tokens (
    token_hash TEXT PRIMARY KEY,
    creator_id TEXT NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL,
    used_at INTEGER,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    creator_id TEXT NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS uploads (
    id TEXT PRIMARY KEY,
    creator_id TEXT NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
    mime_type TEXT NOT NULL,
    filename TEXT NOT NULL,
    size_bytes INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS rounds (
    id TEXT PRIMARY KEY,
    creator_id TEXT NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
    slug TEXT UNIQUE NOT NULL,
    slug_hash TEXT UNIQUE NOT NULL,
    skin_id TEXT NOT NULL,
    title TEXT NOT NULL,
    recipient_name TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('CREATED', 'SHUFFLED', 'CHOSEN', 'EXPIRED')),
    expires_at INTEGER,
    retention_until INTEGER NOT NULL,
    opened_at INTEGER,
    shuffled_at INTEGER,
    gabarito_sent_at INTEGER,
    chosen_slot INTEGER,
    chosen_gift_id TEXT,
    chosen_at INTEGER,
    result_email_sent_at INTEGER,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS gifts (
    id TEXT PRIMARY KEY,
    round_id TEXT NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
    initial_order INTEGER NOT NULL,
    gift_type TEXT NOT NULL DEFAULT 'ITEM' CHECK(gift_type IN ('ITEM', 'VALOR')),
    name TEXT NOT NULL,
    hint TEXT NOT NULL DEFAULT '',
    cash_value_cents INTEGER,
    upload_id TEXT REFERENCES uploads(id),
    sealed_slot INTEGER
  );

  CREATE TABLE IF NOT EXISTS email_logs (
    id TEXT PRIMARY KEY,
    creator_id TEXT NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
    round_id TEXT REFERENCES rounds(id) ON DELETE SET NULL,
    email_type TEXT NOT NULL CHECK(email_type IN ('CADASTRO', 'LOGIN', 'REDEFINICAO', 'GABARITO', 'RESULTADO')),
    recipient_email TEXT NOT NULL,
    subject TEXT NOT NULL,
    html_body TEXT NOT NULL,
    text_body TEXT NOT NULL,
    delivery_status TEXT NOT NULL,
    error_message TEXT,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS password_reset_tokens (
    token_hash TEXT PRIMARY KEY,
    creator_id TEXT NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL,
    used_at INTEGER,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS server_config (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_rounds_creator ON rounds(creator_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_rounds_slug_hash ON rounds(slug_hash);
  CREATE INDEX IF NOT EXISTS idx_gifts_round ON gifts(round_id, initial_order);
  CREATE INDEX IF NOT EXISTS idx_email_logs_creator ON email_logs(creator_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_pwd_reset_creator ON password_reset_tokens(creator_id, created_at DESC);
`);

// Safe idempotent migrations for existing SQLite databases
function ensureSchemaMigrations() {
  const creatorCols = db.prepare('PRAGMA table_info(creators)').all() as Array<{
    name: string;
  }>;
  const creatorColNames = new Set(creatorCols.map((c) => c.name));

  if (!creatorColNames.has('name')) {
    db.exec("ALTER TABLE creators ADD COLUMN name TEXT NOT NULL DEFAULT ''");
  }
  if (!creatorColNames.has('password_hash')) {
    db.exec("ALTER TABLE creators ADD COLUMN password_hash TEXT NOT NULL DEFAULT ''");
  }
  if (!creatorColNames.has('welcome_status')) {
    db.exec('ALTER TABLE creators ADD COLUMN welcome_status TEXT');
  }
  if (!creatorColNames.has('welcome_notice')) {
    db.exec('ALTER TABLE creators ADD COLUMN welcome_notice TEXT');
  }

  // Allow nullable upload_id and support gift_type / cash_value_cents in gifts
  const giftCols = db.prepare('PRAGMA table_info(gifts)').all() as Array<{
    name: string;
    notnull: number;
  }>;
  const uploadCol = giftCols.find((c) => c.name === 'upload_id');
  if (uploadCol && uploadCol.notnull === 1) {
    db.pragma('foreign_keys = OFF');
    db.transaction(() => {
      db.exec(`
        CREATE TABLE gifts_migrated (
          id TEXT PRIMARY KEY,
          round_id TEXT NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
          initial_order INTEGER NOT NULL,
          gift_type TEXT NOT NULL DEFAULT 'ITEM' CHECK(gift_type IN ('ITEM', 'VALOR')),
          name TEXT NOT NULL,
          hint TEXT NOT NULL DEFAULT '',
          cash_value_cents INTEGER,
          upload_id TEXT REFERENCES uploads(id),
          sealed_slot INTEGER
        );
        INSERT INTO gifts_migrated (id, round_id, initial_order, name, hint, upload_id, sealed_slot)
        SELECT id, round_id, initial_order, name, hint, upload_id, sealed_slot FROM gifts;
        DROP TABLE gifts;
        ALTER TABLE gifts_migrated RENAME TO gifts;
        CREATE INDEX IF NOT EXISTS idx_gifts_round ON gifts(round_id, initial_order);
      `);
    })();
    db.pragma('foreign_keys = ON');
  }

  const updatedGiftCols = db.prepare('PRAGMA table_info(gifts)').all() as Array<{
    name: string;
  }>;
  const giftColNames = new Set(updatedGiftCols.map((c) => c.name));
  if (!giftColNames.has('gift_type')) {
    db.exec("ALTER TABLE gifts ADD COLUMN gift_type TEXT NOT NULL DEFAULT 'ITEM'");
  }
  if (!giftColNames.has('cash_value_cents')) {
    db.exec('ALTER TABLE gifts ADD COLUMN cash_value_cents INTEGER');
  }

  // Ensure email_logs CHECK constraint includes CADASTRO and REDEFINICAO
  const emailLogTableSql = db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'email_logs'")
    .get() as { sql: string } | undefined;
  if (
    emailLogTableSql &&
    (!emailLogTableSql.sql.includes("'CADASTRO'") ||
      !emailLogTableSql.sql.includes("'REDEFINICAO'"))
  ) {
    db.pragma('foreign_keys = OFF');
    db.transaction(() => {
      db.exec(`
        CREATE TABLE email_logs_migrated (
          id TEXT PRIMARY KEY,
          creator_id TEXT NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
          round_id TEXT REFERENCES rounds(id) ON DELETE SET NULL,
          email_type TEXT NOT NULL CHECK(email_type IN ('CADASTRO', 'LOGIN', 'REDEFINICAO', 'GABARITO', 'RESULTADO')),
          recipient_email TEXT NOT NULL,
          subject TEXT NOT NULL,
          html_body TEXT NOT NULL,
          text_body TEXT NOT NULL,
          delivery_status TEXT NOT NULL,
          error_message TEXT,
          created_at INTEGER NOT NULL
        );
        INSERT INTO email_logs_migrated
        SELECT id, creator_id, round_id, email_type, recipient_email, subject, html_body, text_body, delivery_status, error_message, created_at
        FROM email_logs;
        DROP TABLE email_logs;
        ALTER TABLE email_logs_migrated RENAME TO email_logs;
        CREATE INDEX IF NOT EXISTS idx_email_logs_creator ON email_logs(creator_id, created_at DESC);
      `);
    })();
    db.pragma('foreign_keys = ON');
  }
}

ensureSchemaMigrations();

export interface CreatorRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  welcome_status: string | null;
  welcome_notice: string | null;
  created_at: number;
}

export interface RoundRow {
  id: string;
  creator_id: string;
  slug: string;
  slug_hash: string;
  skin_id: string;
  title: string;
  recipient_name: string;
  status: 'CREATED' | 'SHUFFLED' | 'CHOSEN' | 'EXPIRED';
  expires_at: number | null;
  retention_until: number;
  opened_at: number | null;
  shuffled_at: number | null;
  gabarito_sent_at: number | null;
  chosen_slot: number | null;
  chosen_gift_id: string | null;
  chosen_at: number | null;
  result_email_sent_at: number | null;
  created_at: number;
}

export interface GiftRow {
  id: string;
  round_id: string;
  initial_order: number;
  gift_type: 'ITEM' | 'VALOR';
  name: string;
  hint: string;
  cash_value_cents: number | null;
  upload_id: string | null;
  sealed_slot: number | null;
}

export interface UploadRow {
  id: string;
  creator_id: string;
  mime_type: string;
  filename: string;
  size_bytes: number;
  created_at: number;
}

export function deleteOrphanedUploads() {
  const orphans = db
    .prepare(
      `SELECT u.id, u.filename FROM uploads u
       WHERE NOT EXISTS (SELECT 1 FROM gifts g WHERE g.upload_id = u.id)
       AND u.created_at < ?`
    )
    .all(Date.now() - 60 * 60 * 1000) as Array<{ id: string; filename: string }>;

  for (const item of orphans) {
    const safePath = path.resolve(UPLOADS_DIR, item.filename);
    if (safePath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(safePath)) {
      fs.unlinkSync(safePath);
    }
    db.prepare('DELETE FROM uploads WHERE id = ?').run(item.id);
  }
}

export function runRetentionAndExpirationSweep() {
  const now = Date.now();
  db.prepare(
    `UPDATE rounds SET status = 'EXPIRED'
     WHERE expires_at IS NOT NULL AND expires_at <= ? AND status IN ('CREATED', 'SHUFFLED')`
  ).run(now);

  db.prepare('DELETE FROM auth_tokens WHERE expires_at <= ?').run(now);
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now);

  const expiredRetentionRounds = db
    .prepare('SELECT id FROM rounds WHERE retention_until <= ?')
    .all(now) as Array<{ id: string }>;

  for (const r of expiredRetentionRounds) {
    deleteRoundAndAssets(r.id);
  }

  deleteOrphanedUploads();
}

export function deleteRoundAndAssets(roundId: string) {
  const uploadRows = db
    .prepare(
      'SELECT DISTINCT upload_id FROM gifts WHERE round_id = ? AND upload_id IS NOT NULL'
    )
    .all(roundId) as Array<{ upload_id: string }>;

  db.prepare('DELETE FROM rounds WHERE id = ?').run(roundId);

  for (const row of uploadRows) {
    const stillUsed = db
      .prepare('SELECT 1 FROM gifts WHERE upload_id = ? LIMIT 1')
      .get(row.upload_id);
    if (!stillUsed) {
      const upload = db
        .prepare('SELECT filename FROM uploads WHERE id = ?')
        .get(row.upload_id) as { filename: string } | undefined;
      if (upload) {
        const safePath = path.resolve(UPLOADS_DIR, upload.filename);
        if (safePath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(safePath)) {
          fs.unlinkSync(safePath);
        }
        db.prepare('DELETE FROM uploads WHERE id = ?').run(row.upload_id);
      }
    }
  }
}

export function getOrCreateMediaSigningSecret(): string {
  const row = db
    .prepare("SELECT value FROM server_config WHERE key = 'media_signing_key'")
    .get() as { value: string } | undefined;
  if (row?.value && row.value.length >= 32) {
    return row.value;
  }
  const generated = crypto.randomBytes(32).toString('hex');
  db.prepare(
    "INSERT OR IGNORE INTO server_config (key, value) VALUES ('media_signing_key', ?)"
  ).run(generated);
  const stored = db
    .prepare("SELECT value FROM server_config WHERE key = 'media_signing_key'")
    .get() as { value: string } | undefined;
  return stored?.value || generated;
}

runRetentionAndExpirationSweep();
setInterval(runRetentionAndExpirationSweep, 15 * 60 * 1000).unref();
