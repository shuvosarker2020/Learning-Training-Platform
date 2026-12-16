import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BACKEND_ROOT = path.resolve(__dirname, '../..');
const WORKSPACE_ROOT = path.resolve(BACKEND_ROOT, '..');

dotenv.config({ path: path.join(BACKEND_ROOT, '.env') });
dotenv.config({ path: path.join(WORKSPACE_ROOT, '.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';

// Require explicit strong JWT_SECRET in strict production mode
const rawJwtSecret = process.env.JWT_SECRET;
if (isProd && process.env.STRICT_SECURITY === 'true' && (!rawJwtSecret || rawJwtSecret.length < 32)) {
  throw new Error('FATAL: JWT_SECRET must be set to at least 32 characters in strict production mode.');
}

export const env = {
  nodeEnv,
  isProd,
  port: parseInt(process.env.PORT || '5000', 10),
  host: process.env.HOST || '0.0.0.0',

  // Security
  jwtSecret: rawJwtSecret || 'ngntc-dev-zero-trust-secret-change-in-production-9824!',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  corsOrigins: (process.env.CORS_ORIGINS || '*')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  enableDemoAuth: process.env.ENABLE_DEMO_AUTH
    ? process.env.ENABLE_DEMO_AUTH === 'true'
    : true,
  allowDemoGoogleOauth: process.env.ALLOW_DEMO_OAUTH
    ? process.env.ALLOW_DEMO_OAUTH === 'true'
    : !process.env.GOOGLE_CLIENT_ID,
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',

  // Database (PostgreSQL in Docker/K8s, or SQLite standalone fallback)
  dbClient: process.env.DB_CLIENT || (process.env.DATABASE_URL || process.env.DB_PRIMARY_HOST ? 'postgres' : 'sqlite'),
  databaseUrl: process.env.DATABASE_URL || '',
  dbPrimaryHost: process.env.DB_PRIMARY_HOST || 'localhost',
  dbReplicaHosts: (process.env.DB_REPLICA_HOSTS || process.env.DB_REPLICA_1_HOST || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  dbPort: parseInt(process.env.DB_PORT || '5432', 10),
  dbName: process.env.DB_NAME || 'ngntc_enterprise_db',
  dbUser: process.env.DB_USER || 'ngntc_admin',
  dbPassword: process.env.DB_PASSWORD || 'secret_db_pass',
  dbSsl: process.env.DB_SSL === 'true',
  dbFallbackSqlite: process.env.DB_FALLBACK_SQLITE !== 'false',
  sqlitePath: process.env.SQLITE_PATH || path.join(BACKEND_ROOT, 'data', 'ngntc.db'),

  // Redis
  redisUrl: process.env.REDIS_URL || '',
  redisHost: process.env.REDIS_HOST || '',
  redisPort: parseInt(process.env.REDIS_PORT || '6379', 10),
  redisPassword: process.env.REDIS_PASSWORD || '',

  // Email / SMTP
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: parseInt(process.env.SMTP_PORT || '587', 10),
  smtpSecure: process.env.SMTP_SECURE === 'true',
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  smtpFrom: process.env.SMTP_FROM || 'Next Generation Network Training Centre <no-reply@ngntc.edu>',

  // Multi-Channel Support Escalation & Live Sharing (Email, Telegram, WhatsApp, SMS)
  concernPersonName: process.env.CONCERN_PERSON_NAME || 'NGNTC Academic Coordinator',
  concernEmail: process.env.CONCERN_EMAIL || 'admin@ngntc.edu',
  concernTelegramHandle: process.env.CONCERN_TELEGRAM_HANDLE || 'ngntc_support',
  telegramBotToken: process.env.TELEGRAM_BOT_TOKEN || '',
  telegramChatId: process.env.TELEGRAM_CHAT_ID || '',
  concernWhatsappNumber: process.env.CONCERN_WHATSAPP_NUMBER || '+8801700000000',
  whatsappApiUrl: process.env.WHATSAPP_API_URL || '',
  whatsappAccessToken: process.env.WHATSAPP_ACCESS_TOKEN || '',
  smsWebhookUrl: process.env.SMS_WEBHOOK_URL || '',

  // Storage & Serving
  backendRoot: BACKEND_ROOT,
  workspaceRoot: WORKSPACE_ROOT,
  uploadDir: process.env.UPLOAD_DIR || path.join(BACKEND_ROOT, 'storage', 'uploads'),
  backupDir: process.env.BACKUP_DIR || path.join(BACKEND_ROOT, 'storage', 'backups'),
  frontendDistDir: process.env.FRONTEND_DIST_DIR || path.join(WORKSPACE_ROOT, 'frontend', 'dist'),
  serveFrontend: process.env.SERVE_FRONTEND !== 'false',
  publicUrl: process.env.PUBLIC_URL || 'http://localhost:5000',
  enableCron: process.env.ENABLE_CRON !== 'false',
};
