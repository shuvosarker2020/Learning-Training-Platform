import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import pg from 'pg';
import { env } from './env.js';

const { Pool } = pg;

let mode = 'uninitialized'; // 'postgres' | 'sqlite'
let pgPrimaryPool = null;
let pgReplicaPools = [];
let sqliteDb = null;
let activeSqlitePath = env.sqlitePath;

const SQLITE_SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  username TEXT,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT,
  role TEXT NOT NULL DEFAULT 'student',
  avatar TEXT,
  headline TEXT,
  title TEXT,
  department TEXT,
  bio TEXT,
  credentials TEXT,
  auth_provider TEXT DEFAULT 'local',
  security_level TEXT DEFAULT 'Level-3 Zero Trust Verified',
  assigned_batch TEXT DEFAULT 'Cohort Alpha',
  enrolled_track TEXT DEFAULT 'AI-301: Enterprise AI & Autonomous Network Intelligence',
  overall_progress INTEGER DEFAULT 0,
  credits_earned INTEGER DEFAULT 0,
  certificates_earned INTEGER DEFAULT 0,
  access_options TEXT NOT NULL DEFAULT '{"gpuSandbox":true,"p4SwitchLab":true,"videoVault":true,"examVouchers":true,"downloadVault":true}',
  skills TEXT NOT NULL DEFAULT '[]',
  profile_meta TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username ON users(LOWER(username)) WHERE username IS NOT NULL;

CREATE TABLE IF NOT EXISTS courses (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  track TEXT NOT NULL,
  badge TEXT,
  level TEXT,
  duration TEXT,
  instructor TEXT,
  instructor_title TEXT,
  instructor_avatar TEXT,
  rating REAL DEFAULT 4.9,
  enrolled_count INTEGER DEFAULT 0,
  price TEXT NOT NULL,
  thumbnail TEXT,
  description TEXT,
  syllabus TEXT NOT NULL DEFAULT '[]',
  schedule_status TEXT NOT NULL DEFAULT 'Ongoing',
  start_date TEXT NOT NULL DEFAULT 'Active Cohort',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS enrollments (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  progress INTEGER DEFAULT 0,
  cohort TEXT DEFAULT 'Cohort Alpha',
  status TEXT DEFAULT 'Active',
  enrolled_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(user_id, course_id)
);

CREATE TABLE IF NOT EXISTS assigned_resources (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  type TEXT NOT NULL,
  status TEXT NOT NULL,
  access_url TEXT NOT NULL,
  expiry TEXT NOT NULL,
  badge TEXT NOT NULL,
  permission_key TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS live_sessions (
  id TEXT PRIMARY KEY,
  course_id TEXT,
  title TEXT NOT NULL,
  instructor TEXT NOT NULL,
  instructor_id TEXT,
  session_date TEXT NOT NULL,
  session_time TEXT NOT NULL,
  status TEXT DEFAULT 'Scheduled',
  is_live_now INTEGER DEFAULT 0,
  platform TEXT NOT NULL,
  platform_name TEXT NOT NULL,
  meeting_url TEXT NOT NULL,
  passcode TEXT,
  attendees_count INTEGER DEFAULT 0,
  require_trainer_approval INTEGER DEFAULT 1,
  mute_all INTEGER DEFAULT 0,
  recording_active INTEGER DEFAULT 0,
  shared_info TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS session_access (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  user_email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending',
  mic_muted INTEGER DEFAULT 1,
  hand_raised INTEGER DEFAULT 0,
  decided_by TEXT,
  requested_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(session_id, user_id)
);

CREATE TABLE IF NOT EXISTS session_recordings (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  title TEXT NOT NULL,
  instructor TEXT NOT NULL,
  started_by TEXT,
  duration_seconds INTEGER DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Recording',
  document_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  sender_id TEXT,
  sender_name TEXT NOT NULL,
  sender_role TEXT NOT NULL,
  message_text TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_chat_session ON chat_messages(session_id, created_at);

CREATE TABLE IF NOT EXISTS video_lectures (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  course TEXT NOT NULL,
  duration TEXT NOT NULL,
  resolution TEXT NOT NULL,
  uploaded_at TEXT NOT NULL,
  views INTEGER DEFAULT 0,
  url TEXT NOT NULL,
  poster TEXT,
  chapters TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS video_notes (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  video_id TEXT NOT NULL REFERENCES video_lectures(id) ON DELETE CASCADE,
  notes TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY(user_id, video_id)
);

CREATE TABLE IF NOT EXISTS exams (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  course TEXT NOT NULL,
  total_questions INTEGER NOT NULL,
  duration_minutes INTEGER NOT NULL,
  passing_score INTEGER NOT NULL,
  difficulty TEXT NOT NULL,
  due_date TEXT NOT NULL,
  attempts_allowed INTEGER DEFAULT 3,
  status TEXT DEFAULT 'Available',
  questions TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS exam_submissions (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  score INTEGER NOT NULL,
  total INTEGER NOT NULL,
  percentage INTEGER NOT NULL,
  passed INTEGER NOT NULL,
  answers TEXT NOT NULL DEFAULT '{}',
  credential_hash TEXT,
  submitted_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  type TEXT NOT NULL,
  size TEXT NOT NULL,
  category TEXT NOT NULL,
  course TEXT NOT NULL,
  course_category TEXT DEFAULT 'Artificial Intelligence',
  level TEXT DEFAULT 'Intermediate',
  description TEXT,
  downloads INTEGER DEFAULT 0,
  security TEXT DEFAULT 'Encrypted AES-256',
  file_path TEXT,
  original_name TEXT,
  uploaded_by TEXT,
  updated_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS payments (
  invoice_id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  student_name TEXT NOT NULL,
  student_email TEXT NOT NULL,
  course_code TEXT NOT NULL,
  amount TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending',
  payment_method TEXT,
  paid_date TEXT DEFAULT '-',
  due_date TEXT NOT NULL,
  reminders_sent INTEGER DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_payments_student ON payments(student_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  time_label TEXT NOT NULL,
  type TEXT NOT NULL,
  unread INTEGER DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS email_logs (
  id TEXT PRIMARY KEY,
  recipient TEXT NOT NULL,
  recipient_name TEXT NOT NULL,
  type TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT,
  time_label TEXT NOT NULL,
  status TEXT NOT NULL,
  provider TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS support_queries (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  user_name TEXT NOT NULL,
  user_email TEXT,
  question TEXT NOT NULL,
  system_reply TEXT NOT NULL,
  confidence INTEGER DEFAULT 100,
  escalated INTEGER DEFAULT 0,
  concern_person TEXT,
  concern_role TEXT,
  concern_email TEXT,
  concern_telegram TEXT,
  concern_whatsapp TEXT,
  channels_dispatched TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'Answered',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS site_notices (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'notice',
  severity TEXT NOT NULL DEFAULT 'info',
  show_as_banner INTEGER DEFAULT 0,
  audience TEXT NOT NULL DEFAULT 'all',
  created_by TEXT,
  is_active INTEGER DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS trainer_applications (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  username TEXT,
  email TEXT NOT NULL,
  phone TEXT,
  title TEXT,
  department TEXT,
  credentials TEXT,
  bio TEXT,
  password_hash TEXT,
  cv_file_path TEXT,
  cv_original_name TEXT,
  cv_size TEXT,
  status TEXT NOT NULL DEFAULT 'Pending',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`;

function toPgPlaceholders(sql) {
  let index = 0;
  return sql.replace(/\?/g, () => `$${++index}`);
}

function normalizeParams(params = []) {
  return params.map((p) => (p === undefined ? null : typeof p === 'boolean' ? (mode === 'sqlite' ? (p ? 1 : 0) : p) : p));
}

export const dbConfig = {
  primary: {
    host: env.dbPrimaryHost,
    port: env.dbPort,
    database: env.dbName,
    user: env.dbUser,
    pool: { min: 10, max: 100, idleTimeoutMillis: 30000 },
  },
  replicas: env.dbReplicaHosts.map((host) => ({ host, port: env.dbPort, database: env.dbName })),
  redisCache: {
    host: env.redisHost || 'in-memory-fallback',
    port: env.redisPort,
    ttlSeconds: 300,
  },
};

export function getDbConnection(queryType = 'READ') {
  if (mode === 'sqlite') {
    return { target: 'SQLITE_PRIMARY', host: env.sqlitePath };
  }
  if (queryType === 'WRITE' || pgReplicaPools.length === 0) {
    return { target: 'PRIMARY_MASTER', host: env.dbPrimaryHost };
  }
  const idx = Math.floor(Math.random() * pgReplicaPools.length);
  return { target: 'READ_REPLICA', host: env.dbReplicaHosts[idx] || env.dbPrimaryHost };
}

async function initPostgres() {
  const basePoolOpts = env.databaseUrl
    ? {
        connectionString: env.databaseUrl,
        ssl: env.dbSsl ? { rejectUnauthorized: false } : false,
        max: 50,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 5000,
      }
    : {
        host: env.dbPrimaryHost,
        port: env.dbPort,
        database: env.dbName,
        user: env.dbUser,
        password: env.dbPassword,
        ssl: env.dbSsl ? { rejectUnauthorized: false } : false,
        max: 50,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 5000,
      };

  pgPrimaryPool = new Pool(basePoolOpts);
  await pgPrimaryPool.query('SELECT 1');

  const initSqlPath = path.join(env.workspaceRoot, 'infra', 'db', 'init.sql');
  if (fs.existsSync(initSqlPath)) {
    const schemaSql = fs.readFileSync(initSqlPath, 'utf8');
    await pgPrimaryPool.query(schemaSql);
  }

  pgReplicaPools = [];
  for (const replicaHost of env.dbReplicaHosts) {
    try {
      const rPool = new Pool({
        host: replicaHost,
        port: env.dbPort,
        database: env.dbName,
        user: env.dbUser,
        password: env.dbPassword,
        ssl: env.dbSsl ? { rejectUnauthorized: false } : false,
        max: 50,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 3000,
      });
      await rPool.query('SELECT 1');
      pgReplicaPools.push(rPool);
    } catch {
      // Replica not available yet; primary will serve reads seamlessly
    }
  }
  mode = 'postgres';
  await runSchemaMigrations();
}

function initSqlite(customPath) {
  const dbFilePath = customPath || env.sqlitePath;
  if (dbFilePath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbFilePath), { recursive: true });
  }
  activeSqlitePath = dbFilePath;
  sqliteDb = new DatabaseSync(dbFilePath);
  sqliteDb.exec(SQLITE_SCHEMA);
  mode = 'sqlite';
}

/**
 * Safely adds new columns and tables on existing PostgreSQL or SQLite deployments without data loss.
 */
async function runSchemaMigrations() {
  if (mode === 'postgres') {
    const pgAlters = [
      `ALTER TABLE users ADD COLUMN IF NOT EXISTS username TEXT`,
      `CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username ON users(LOWER(username)) WHERE username IS NOT NULL`,
      `ALTER TABLE courses ADD COLUMN IF NOT EXISTS schedule_status TEXT NOT NULL DEFAULT 'Ongoing'`,
      `ALTER TABLE courses ADD COLUMN IF NOT EXISTS start_date TEXT NOT NULL DEFAULT 'Active Cohort'`,
      `ALTER TABLE live_sessions ADD COLUMN IF NOT EXISTS require_trainer_approval BOOLEAN DEFAULT TRUE`,
      `ALTER TABLE live_sessions ADD COLUMN IF NOT EXISTS mute_all BOOLEAN DEFAULT FALSE`,
      `ALTER TABLE live_sessions ADD COLUMN IF NOT EXISTS recording_active BOOLEAN DEFAULT FALSE`,
      `ALTER TABLE live_sessions ADD COLUMN IF NOT EXISTS shared_info JSONB NOT NULL DEFAULT '[]'::jsonb`,
      `ALTER TABLE documents ADD COLUMN IF NOT EXISTS course_category TEXT DEFAULT 'Artificial Intelligence'`,
      `ALTER TABLE documents ADD COLUMN IF NOT EXISTS level TEXT DEFAULT 'Intermediate'`,
      `ALTER TABLE documents ADD COLUMN IF NOT EXISTS description TEXT`,
    ];
    for (const stmt of pgAlters) {
      await pgPrimaryPool.query(stmt).catch(() => {});
    }
    return;
  }

  const ensureSqliteCol = (table, col, def) => {
    const cols = sqliteDb.prepare(`PRAGMA table_info(${table})`).all();
    if (!cols.some((c) => c.name === col)) {
      sqliteDb.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
    }
  };
  ensureSqliteCol('users', 'username', 'TEXT');
  ensureSqliteCol('courses', 'schedule_status', "TEXT NOT NULL DEFAULT 'Ongoing'");
  ensureSqliteCol('courses', 'start_date', "TEXT NOT NULL DEFAULT 'Active Cohort'");
  ensureSqliteCol('live_sessions', 'require_trainer_approval', 'INTEGER DEFAULT 1');
  ensureSqliteCol('live_sessions', 'mute_all', 'INTEGER DEFAULT 0');
  ensureSqliteCol('live_sessions', 'recording_active', 'INTEGER DEFAULT 0');
  ensureSqliteCol('live_sessions', 'shared_info', "TEXT NOT NULL DEFAULT '[]'");
  ensureSqliteCol('documents', 'course_category', "TEXT DEFAULT 'Artificial Intelligence'");
  ensureSqliteCol('documents', 'level', "TEXT DEFAULT 'Intermediate'");
  ensureSqliteCol('documents', 'description', 'TEXT');
  try {
    sqliteDb.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username ON users(LOWER(username)) WHERE username IS NOT NULL`);
  } catch {
    // ignore if duplicate legacy data exists
  }
}

export async function initDatabase(options = {}) {
  if (options.sqlitePath) {
    initSqlite(options.sqlitePath);
    await runSchemaMigrations();
    return mode;
  }

  if (env.dbClient === 'postgres') {
    const maxRetries = parseInt(process.env.DB_CONNECT_RETRIES || '5', 10);
    let lastErr;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        await initPostgres();
        return mode;
      } catch (err) {
        lastErr = err;
        if (attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, 2000));
        }
      }
    }
    if (!env.dbFallbackSqlite) {
      throw lastErr;
    }
    console.warn(`PostgreSQL connection failed (${lastErr.message}); falling back to persistent SQLite (${env.sqlitePath}).`);
  }

  initSqlite();
  await runSchemaMigrations();
  return mode;
}

export async function dbAll(sql, params = [], { write = false } = {}) {
  const cleanParams = normalizeParams(params);
  if (mode === 'postgres') {
    const pool = !write && pgReplicaPools.length > 0
      ? pgReplicaPools[Math.floor(Math.random() * pgReplicaPools.length)]
      : pgPrimaryPool;
    const res = await pool.query(toPgPlaceholders(sql), cleanParams);
    return res.rows;
  }
  const stmt = sqliteDb.prepare(sql);
  return stmt.all(...cleanParams);
}

export async function dbGet(sql, params = [], { write = false } = {}) {
  const rows = await dbAll(sql, params, { write });
  return rows[0] || null;
}

export async function dbRun(sql, params = []) {
  const cleanParams = normalizeParams(params);
  if (mode === 'postgres') {
    const res = await pgPrimaryPool.query(toPgPlaceholders(sql), cleanParams);
    return { changes: res.rowCount || 0 };
  }
  const stmt = sqliteDb.prepare(sql);
  const info = stmt.run(...cleanParams);
  return { changes: Number(info.changes || 0) };
}

export async function getDbHealth() {
  try {
    await dbGet('SELECT 1 AS ok');
    return {
      ok: true,
      mode,
      primaryHost: mode === 'postgres' ? env.dbPrimaryHost : activeSqlitePath,
      replicasActive: mode === 'postgres' ? pgReplicaPools.length : 0,
    };
  } catch (err) {
    return { ok: false, mode, error: err.message };
  }
}

export function getDbMode() {
  return mode;
}

export function getSqliteFilePath() {
  return activeSqlitePath;
}

export function createSqliteBackup(destPath) {
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  if (!sqliteDb || activeSqlitePath === ':memory:') {
    fs.writeFileSync(destPath, `SQLite snapshot placeholder at ${new Date().toISOString()}\n`);
    return destPath;
  }
  const escaped = destPath.replace(/'/g, "''");
  sqliteDb.exec(`VACUUM INTO '${escaped}'`);
  return destPath;
}

export async function closeDatabase() {
  if (pgPrimaryPool) {
    await pgPrimaryPool.end().catch(() => {});
    pgPrimaryPool = null;
  }
  for (const rPool of pgReplicaPools) {
    await rPool.end().catch(() => {});
  }
  pgReplicaPools = [];
  if (sqliteDb) {
    sqliteDb.close();
    sqliteDb = null;
  }
  mode = 'uninitialized';
}
