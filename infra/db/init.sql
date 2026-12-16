-- ==============================================================================
-- Next Generation Network Training Centre (NGNTC)
-- Enterprise PostgreSQL 16 Schema & Initial Seed Data
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Users (Students, Trainers, Admins)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  username TEXT,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'trainer', 'admin')),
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
  access_options JSONB NOT NULL DEFAULT '{"gpuSandbox":true,"p4SwitchLab":true,"videoVault":true,"examVouchers":true,"downloadVault":true}'::jsonb,
  skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  profile_meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username ON users(LOWER(username)) WHERE username IS NOT NULL;

-- 2. Courses & Curricula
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
  rating NUMERIC(3,2) DEFAULT 4.9,
  enrolled_count INTEGER DEFAULT 0,
  price TEXT NOT NULL,
  thumbnail TEXT,
  description TEXT,
  syllabus JSONB NOT NULL DEFAULT '[]'::jsonb,
  schedule_status TEXT NOT NULL DEFAULT 'Ongoing',
  start_date TEXT NOT NULL DEFAULT 'Active Cohort',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Student Enrollments
CREATE TABLE IF NOT EXISTS enrollments (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  progress INTEGER DEFAULT 0,
  cohort TEXT DEFAULT 'Cohort Alpha',
  status TEXT DEFAULT 'Active',
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, course_id)
);

-- 4. Assigned Resources per Student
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

-- 5. Live Training Sessions & Meeting Links
CREATE TABLE IF NOT EXISTS live_sessions (
  id TEXT PRIMARY KEY,
  course_id TEXT,
  title TEXT NOT NULL,
  instructor TEXT NOT NULL,
  instructor_id TEXT,
  session_date TEXT NOT NULL,
  session_time TEXT NOT NULL,
  status TEXT DEFAULT 'Scheduled',
  is_live_now BOOLEAN DEFAULT FALSE,
  platform TEXT NOT NULL,
  platform_name TEXT NOT NULL,
  meeting_url TEXT NOT NULL,
  passcode TEXT,
  attendees_count INTEGER DEFAULT 0,
  require_trainer_approval BOOLEAN DEFAULT TRUE,
  mute_all BOOLEAN DEFAULT FALSE,
  recording_active BOOLEAN DEFAULT FALSE,
  shared_info JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5b. Live Session Participant Permissions & Controls (Trainer Allow / Mute / Hand)
CREATE TABLE IF NOT EXISTS session_access (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  user_email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Allowed', 'Denied')),
  mic_muted BOOLEAN DEFAULT TRUE,
  hand_raised BOOLEAN DEFAULT FALSE,
  decided_by TEXT,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(session_id, user_id)
);

-- 5c. Live Session Recordings
CREATE TABLE IF NOT EXISTS session_recordings (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  title TEXT NOT NULL,
  instructor TEXT NOT NULL,
  started_by TEXT,
  duration_seconds INTEGER DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Recording',
  document_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Live Session Chat Messages
CREATE TABLE IF NOT EXISTS chat_messages (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  sender_id TEXT,
  sender_name TEXT NOT NULL,
  sender_role TEXT NOT NULL,
  message_text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_session ON chat_messages(session_id, created_at);

-- 7. Video Lectures & Student Private Notes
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
  chapters JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS video_notes (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  video_id TEXT NOT NULL REFERENCES video_lectures(id) ON DELETE CASCADE,
  notes TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY(user_id, video_id)
);

-- 8. Exams & Submissions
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
  questions JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS exam_submissions (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  score INTEGER NOT NULL,
  total INTEGER NOT NULL,
  percentage INTEGER NOT NULL,
  passed BOOLEAN NOT NULL,
  answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  credential_hash TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Documents & Lab Vault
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
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Payments & Invoices
CREATE TABLE IF NOT EXISTS payments (
  invoice_id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  student_name TEXT NOT NULL,
  student_email TEXT NOT NULL,
  course_code TEXT NOT NULL,
  amount TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Paid', 'Pending', 'Overdue')),
  payment_method TEXT,
  paid_date TEXT DEFAULT '-',
  due_date TEXT NOT NULL,
  reminders_sent INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_student ON payments(student_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);

-- 11. Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT, -- NULL means global broadcast
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  time_label TEXT NOT NULL,
  type TEXT NOT NULL,
  unread BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Email Dispatch Logs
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
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. ULTRA AI Support Chat & Multi-Channel Escalation Queries
CREATE TABLE IF NOT EXISTS support_queries (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  user_name TEXT NOT NULL,
  user_email TEXT,
  question TEXT NOT NULL,
  system_reply TEXT NOT NULL,
  confidence INTEGER DEFAULT 100,
  escalated BOOLEAN DEFAULT FALSE,
  concern_person TEXT,
  concern_role TEXT,
  concern_email TEXT,
  concern_telegram TEXT,
  concern_whatsapp TEXT,
  channels_dispatched JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'Answered',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Website Declaration Banners & Profile Notice Board
CREATE TABLE IF NOT EXISTS site_notices (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'notice',
  severity TEXT NOT NULL DEFAULT 'info',
  show_as_banner BOOLEAN DEFAULT FALSE,
  audience TEXT NOT NULL DEFAULT 'all',
  created_by TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. Trainer Applications with Uploaded CV / Resume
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
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
