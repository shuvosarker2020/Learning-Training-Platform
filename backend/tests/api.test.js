import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

// Use isolated temp DB and test settings before importing server
const testTmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ngntc-test-'));
process.env.NODE_ENV = 'test';
process.env.ENABLE_CRON = 'false';
process.env.ENABLE_DEMO_AUTH = 'true';
process.env.ALLOW_DEMO_OAUTH = 'true';
process.env.UPLOAD_DIR = path.join(testTmpDir, 'uploads');
process.env.BACKUP_DIR = path.join(testTmpDir, 'backups');

const { startServer } = await import('../src/server.js');
const { stopScheduler } = await import('../src/services/scheduler.js');
const { closeCache } = await import('../src/services/cache.js');
const { closeDatabase } = await import('../src/config/database.js');

let server;
let baseUrl;
let studentToken;
let studentId;
let trainerToken;
let adminToken;
let uploadedDocId;

test.before(async () => {
  const started = await startServer({
    port: 0,
    host: '127.0.0.1',
    sqlitePath: path.join(testTmpDir, 'test.db'),
  });
  server = started.server;
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

test.after(async () => {
  stopScheduler();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await closeCache();
  await closeDatabase();
  fs.rmSync(testTmpDir, { recursive: true, force: true });
});

async function req(urlPath, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  if (opts.body && !(opts.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(`${baseUrl}${urlPath}`, { ...opts, headers });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: res.status, headers: res.headers, text, json };
}

test('1. Health, Readiness, and Frontend SPA static serving', async () => {
  const health = await req('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.json.status, 'OPTIMAL');
  assert.equal(health.json.database.ok, true);

  const ready = await req('/api/ready');
  assert.equal(ready.status, 200);
  assert.equal(ready.json.ready, true);

  const spa = await req('/');
  assert.equal(spa.status, 200);
  assert.match(spa.text, /Next Generation Network Training Centre/i);

  // Verify HTTP IP-only deployment safety: no forced HTTPS upgrade or HSTS when PUBLIC_URL is http://
  const csp = spa.headers.get('content-security-policy') || '';
  assert.equal(csp.includes('upgrade-insecure-requests'), false);
  assert.equal(spa.headers.get('strict-transport-security'), null);
});

test('2. Student Signup, Duplicate Guard, and Bcrypt Password Verification', async () => {
  const signup = await req('/api/auth/signup-student', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Nadia Karim',
      email: 'nadia.karim@testdomain.com',
      password: 'StrongPassword123!',
      track: 'AI-301: Enterprise AI & Autonomous Network Intelligence',
    }),
  });
  assert.equal(signup.status, 201);
  assert.ok(signup.json.token);
  assert.equal(signup.json.user.role, 'student');
  studentToken = signup.json.token;
  studentId = signup.json.user.id;

  const duplicate = await req('/api/auth/signup-student', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Nadia Karim',
      email: 'nadia.karim@testdomain.com',
      password: 'StrongPassword123!',
    }),
  });
  assert.equal(duplicate.status, 409);

  const badLogin = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: 'nadia.karim@testdomain.com',
      password: 'WrongPassword',
    }),
  });
  assert.equal(badLogin.status, 401);

  const goodLogin = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: 'nadia.karim@testdomain.com',
      password: 'StrongPassword123!',
    }),
  });
  assert.equal(goodLogin.status, 200);
  assert.ok(goodLogin.json.token);
});

test('3. Gmail OAuth Signup & Trainer Registration', async () => {
  const gmailAuth = await req('/api/auth/google', {
    method: 'POST',
    body: JSON.stringify({
      email: 'eng.tariq@gmail.com',
      name: 'Tariq Engineer',
      role: 'student',
    }),
  });
  assert.equal(gmailAuth.status, 200);
  assert.equal(gmailAuth.json.user.authProvider, 'Google (Gmail)');
  assert.ok(gmailAuth.json.token);

  const trainerSignup = await req('/api/auth/signup-trainer', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Prof. Samira Khan',
      email: 'samira.khan@faculty.ngntc.edu',
      password: 'FacultyPassword123!',
      title: 'Principal Cloud Architect',
    }),
  });
  assert.equal(trainerSignup.status, 201);
  assert.equal(trainerSignup.json.user.role, 'trainer');
  trainerToken = trainerSignup.json.token;
});

test('4. RBAC Enforcement: Unauthenticated & Student blocked from Admin & Trainer routes', async () => {
  const noAuth = await req('/api/admin/overview');
  assert.equal(noAuth.status, 401);

  const studentAdminProbe = await req('/api/admin/overview', {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert.equal(studentAdminProbe.status, 403);

  const studentMeetingProbe = await req('/api/sessions/create-meeting', {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
    body: JSON.stringify({ title: 'Unauthorized Meeting' }),
  });
  assert.equal(studentMeetingProbe.status, 403);

  const trainerMeeting = await req('/api/sessions/create-meeting', {
    method: 'POST',
    headers: { Authorization: `Bearer ${trainerToken}` },
    body: JSON.stringify({
      title: 'Live Zero-Trust SDN Lab',
      provider: 'jitsi',
      customUrl: 'https://meet.jit.si/NGNTC-Test-Room',
    }),
  });
  assert.equal(trainerMeeting.status, 201);
  assert.equal(trainerMeeting.json.success, true);

  const adminLogin = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: 'admin@ngntc.edu',
      password: process.env.SEED_ADMIN_PASSWORD || 'Admin@NGNTC2026',
    }),
  });
  assert.equal(adminLogin.status, 200);
  assert.equal(adminLogin.json.user.role, 'admin');
  adminToken = adminLogin.json.token;

  const adminOverview = await req('/api/admin/overview', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(adminOverview.status, 200);
  assert.ok(adminOverview.json.students.length >= 5);
});

test('5. Admin Access Governance Enforced on Student Resources & Signed Downloads', async () => {
  // Lock gpuSandbox & downloadVault for our test student
  const lockRes = await req('/api/admin/students/access-options', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      studentId,
      accessOptions: {
        gpuSandbox: false,
        p4SwitchLab: true,
        videoVault: true,
        examVouchers: true,
        downloadVault: false,
      },
    }),
  });
  assert.equal(lockRes.status, 200);

  const studentResources = await req('/api/student/resources', {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert.equal(studentResources.status, 200);
  const gpuRes = studentResources.json.resources.find((r) => r.permissionKey === 'gpuSandbox');
  assert.equal(gpuRes.allowed, false);

  const blockedSign = await req('/api/documents/doc-1/sign', {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert.equal(blockedSign.status, 403);

  // Restore full access
  await req('/api/admin/students/access-options', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      studentId,
      accessOptions: {
        gpuSandbox: true,
        p4SwitchLab: true,
        videoVault: true,
        examVouchers: true,
        downloadVault: true,
      },
    }),
  });
});

test('6. Document Upload & Signed Token Download Security', async () => {
  const form = new FormData();
  form.append('file', new Blob(['eBPF lab telemetry dump test content'], { type: 'text/plain' }), 'lab-test.txt');
  form.append('title', 'Integration Test Lab Trace');

  const uploadRes = await req('/api/documents/upload', {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
    body: form,
  });
  assert.equal(uploadRes.status, 201);
  uploadedDocId = uploadRes.json.document.id;

  const unauthDownload = await req(`/api/documents/${uploadedDocId}/download`);
  assert.equal(unauthDownload.status, 401);

  const badTokenDownload = await req(`/api/documents/${uploadedDocId}/download?token=invalid.jwt.token`);
  assert.equal(badTokenDownload.status, 403);

  const signRes = await req(`/api/documents/${uploadedDocId}/sign`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert.equal(signRes.status, 200);

  const validDownload = await req(signRes.json.downloadUrl);
  assert.equal(validDownload.status, 200);
  assert.equal(validDownload.text, 'eBPF lab telemetry dump test content');
});

test('7. Exam Anti-Cheat Key Stripping, Server Grading, Payments & Live DB Backup', async () => {
  const examsRes = await req('/api/exams', {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert.equal(examsRes.status, 200);
  const firstQ = examsRes.json.exams[0].questions[0];
  assert.equal(firstQ.correct, undefined, 'Exam answer key must not be exposed to client');

  // Submit all 5 correct answers [2, 1, 1, 1, 0]
  const submitRes = await req('/api/exams/exam-net-cert/submit', {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
    body: JSON.stringify({
      answers: { 1: 2, 2: 1, 3: 1, 4: 1, 5: 0 },
    }),
  });
  assert.equal(submitRes.status, 200);
  assert.equal(submitRes.json.passed, true);
  assert.equal(submitRes.json.percentage, 100);
  assert.ok(submitRes.json.credentialHash);

  // Admin extend payment due date, broadcast, and real snapshot backup
  const extendRes = await req('/api/admin/payments/extend-due', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ invoiceId: 'INV-2026-8802', extensionDays: 10 }),
  });
  assert.equal(extendRes.status, 200);
  assert.equal(extendRes.json.extensionDays, 10);

  const broadcastRes = await req('/api/admin/broadcast', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      audience: 'all-students',
      subject: 'Maintenance Complete',
      message: 'Live server upgraded successfully.',
    }),
  });
  assert.equal(broadcastRes.status, 200);
  assert.ok(broadcastRes.json.sentCount >= 1);

  const backupRes = await req('/api/admin/backup', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(backupRes.status, 200);
  assert.equal(backupRes.json.success, true);
  assert.ok(fs.existsSync(backupRes.json.filePath));
  assert.ok(backupRes.json.sha256);
});

test('8. Admin Add & Remove Student and Trainer Accounts (with RBAC & Admin Protection)', async () => {
  // Non-admin blocked from creating or removing users
  const studentCreateProbe = await req('/api/admin/users', {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
    body: JSON.stringify({
      role: 'trainer',
      name: 'Unauthorized Trainer',
      email: 'unauth.trn@ngntc.edu',
      password: 'Password123!',
    }),
  });
  assert.equal(studentCreateProbe.status, 403);

  // Admin creates a student
  const createStudent = await req('/api/admin/users', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      role: 'student',
      name: 'Admin Added Student',
      email: 'admin.added.student@ngntc.edu',
      password: 'StudentPass123!',
      track: 'NET-401: Next-Gen Software-Defined Networking & 5G/6G Core',
      batch: 'Cohort Gamma',
      paymentStatus: 'Paid',
    }),
  });
  assert.equal(createStudent.status, 201);
  assert.equal(createStudent.json.user.role, 'student');
  const createdStudentId = createStudent.json.user.id;

  // Admin creates a trainer
  const createTrainer = await req('/api/admin/users', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      role: 'trainer',
      name: 'Admin Added Trainer',
      email: 'admin.added.trainer@ngntc.edu',
      password: 'TrainerPass123!',
      title: 'Cloud Security Lead',
      assignedCourses: 'SEC-601, SYS-501',
    }),
  });
  assert.equal(createTrainer.status, 201);
  assert.equal(createTrainer.json.user.role, 'trainer');
  const createdTrainerId = createTrainer.json.user.id;

  // Created trainer can log in
  const trainerLogin = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin.added.trainer@ngntc.edu', password: 'TrainerPass123!' }),
  });
  assert.equal(trainerLogin.status, 200);

  // Master Admin account cannot be deleted
  const deleteAdminProbe = await req('/api/admin/users/ADM-001-EXEC', {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(deleteAdminProbe.status, 403);

  // Admin removes both newly created accounts
  const removeStudent = await req(`/api/admin/users/${createdStudentId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(removeStudent.status, 200);
  assert.equal(removeStudent.json.removedUser.id, createdStudentId);

  const removeTrainer = await req(`/api/admin/users/${createdTrainerId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(removeTrainer.status, 200);
  assert.equal(removeTrainer.json.removedUser.id, createdTrainerId);

  // Removed user can no longer log in
  const deletedLogin = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin.added.trainer@ngntc.edu', password: 'TrainerPass123!' }),
  });
  assert.equal(deletedLogin.status, 401);
});
