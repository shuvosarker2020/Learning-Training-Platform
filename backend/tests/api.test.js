import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';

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

test('9. Username Signup & Login + Ongoing & Upcoming Courses', async () => {
  const signupRes = await req('/api/auth/signup-student', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Rafi Ahmed',
      username: 'rafi.ahmed99',
      email: 'rafi.ahmed99@gmail.com',
      password: 'RafiPassword123!',
    }),
  });
  assert.equal(signupRes.status, 201);
  assert.equal(signupRes.json.user.username, 'rafi.ahmed99');

  // Sign in using username + password instead of email
  const usernameLogin = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: 'rafi.ahmed99', password: 'RafiPassword123!' }),
  });
  assert.equal(usernameLogin.status, 200);
  assert.equal(usernameLogin.json.user.email, 'rafi.ahmed99@gmail.com');
  const rafiToken = usernameLogin.json.token;

  const coursesRes = await req('/api/courses', {
    headers: { Authorization: `Bearer ${rafiToken}` },
  });
  assert.equal(coursesRes.status, 200);
  assert.ok(coursesRes.json.courses.some((c) => c.scheduleStatus === 'Upcoming' && c.code === 'AI-402'));
  assert.ok(coursesRes.json.courses.some((c) => c.scheduleStatus !== 'Upcoming' && c.code === 'AI-301'));

  const enrollUpcoming = await req('/api/courses/ngn-ai-402/enroll', {
    method: 'POST',
    headers: { Authorization: `Bearer ${rafiToken}` },
  });
  assert.equal(enrollUpcoming.status, 200);
  assert.equal(enrollUpcoming.json.code, 'AI-402');
});

test('10. ULTRA AI Live Course Chat & Multi-Channel Escalation (Email, Telegram, WhatsApp)', async () => {
  const answeredChat = await req('/api/support/chat', {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
    body: JSON.stringify({ question: 'Tell me the syllabus and fee for AI-301' }),
  });
  assert.equal(answeredChat.status, 200);
  assert.equal(answeredChat.json.answered, true);
  assert.equal(answeredChat.json.escalated, false);
  assert.match(answeredChat.json.reply, /AI-301/);

  const escalatedChat = await req('/api/support/chat', {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
    body: JSON.stringify({ question: 'Can I get a custom corporate team invoice discount for 50 staff?' }),
  });
  assert.equal(escalatedChat.status, 200);
  assert.equal(escalatedChat.json.answered, false);
  assert.equal(escalatedChat.json.escalated, true);
  assert.ok(escalatedChat.json.escalation.channels.email);
  assert.ok(escalatedChat.json.escalation.channels.telegram.shareUrl.includes('https://t.me/'));
  assert.ok(escalatedChat.json.escalation.channels.whatsapp.shareUrl.includes('https://wa.me/'));
});

test('11. Live Class Trainer Allow, Mute All, Recording, Info Share & WhatsApp/SMS Share', async () => {
  // Initial student lobby state -> Not Requested
  const initialState = await req('/api/sessions/sess-101/state', {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert.equal(initialState.status, 200);
  assert.equal(initialState.json.accessStatus, 'Not Requested');

  // Student requests permission
  const joinReq = await req('/api/sessions/sess-101/request-join', {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert.equal(joinReq.status, 201);
  assert.equal(joinReq.json.status, 'Pending');

  // Trainer allows student
  const allowRes = await req(`/api/sessions/sess-101/participants/${studentId}/decision`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${trainerToken}` },
    body: JSON.stringify({ decision: 'Allowed' }),
  });
  assert.equal(allowRes.status, 200);
  assert.equal(allowRes.json.status, 'Allowed');

  // Trainer enables Mute All
  const muteAllRes = await req('/api/sessions/sess-101/mute-all', {
    method: 'POST',
    headers: { Authorization: `Bearer ${trainerToken}` },
    body: JSON.stringify({ muteAll: true }),
  });
  assert.equal(muteAllRes.status, 200);
  assert.equal(muteAllRes.json.muteAll, true);

  const admittedState = await req('/api/sessions/sess-101/state', {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert.equal(admittedState.json.accessStatus, 'Allowed');
  assert.equal(admittedState.json.muteAll, true);
  assert.equal(admittedState.json.micMuted, true);

  // Trainer starts & stops recording
  const startRec = await req('/api/sessions/sess-101/recording', {
    method: 'POST',
    headers: { Authorization: `Bearer ${trainerToken}` },
    body: JSON.stringify({ action: 'start' }),
  });
  assert.equal(startRec.status, 201);
  assert.equal(startRec.json.recordingActive, true);

  const stopRec = await req('/api/sessions/sess-101/recording', {
    method: 'POST',
    headers: { Authorization: `Bearer ${trainerToken}` },
    body: JSON.stringify({ action: 'stop', durationSeconds: 95 }),
  });
  assert.equal(stopRec.status, 200);
  assert.equal(stopRec.json.recordingActive, false);

  // Share meeting info + WhatsApp/SMS links
  const sharedInfoRes = await req('/api/sessions/sess-101/shared-info', {
    method: 'POST',
    headers: { Authorization: `Bearer ${trainerToken}` },
    body: JSON.stringify({ message: 'Download Week 1 Telemetry Slides', attachmentUrl: 'https://ngntc.edu/slides' }),
  });
  assert.equal(sharedInfoRes.status, 201);

  const shareWaSms = await req('/api/sessions/share', {
    method: 'POST',
    headers: { Authorization: `Bearer ${trainerToken}` },
    body: JSON.stringify({
      sessionId: 'sess-101',
      whatsappPhones: '+8801711111111',
      smsPhones: '+8801822222222',
    }),
  });
  assert.equal(shareWaSms.status, 200);
  assert.ok(shareWaSms.json.whatsapp[0].shareUrl.includes('https://wa.me/8801711111111'));
  assert.ok(shareWaSms.json.sms[0].shareUrl.startsWith('sms:+8801822222222'));
});

test('12. Material Upload (.docx) & Multi-Format Reader (Book, Word, Flash, Slides)', async () => {
  // Build a minimal valid DOCX ZIP containing word/document.xml using Node built-in zlib
  const docXml = Buffer.from(
    '<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Chapter 1: Optical Core Routing</w:t></w:r></w:p><w:p><w:r><w:t>DWDM Channels: Sub-millisecond restoration across 800G links.</w:t></w:r></w:p></w:body></w:document>',
    'utf8'
  );
  const compressed = zlib.deflateRawSync(docXml);
  const fileNameBuf = Buffer.from('word/document.xml', 'utf8');

  const localHeader = Buffer.alloc(30 + fileNameBuf.length);
  localHeader.writeUInt32LE(0x04034b50, 0);
  localHeader.writeUInt16LE(20, 4);
  localHeader.writeUInt16LE(8, 8);
  localHeader.writeUInt32LE(compressed.length, 18);
  localHeader.writeUInt32LE(docXml.length, 22);
  localHeader.writeUInt16LE(fileNameBuf.length, 26);
  fileNameBuf.copy(localHeader, 30);

  const cdHeader = Buffer.alloc(46 + fileNameBuf.length);
  cdHeader.writeUInt32LE(0x02014b50, 0);
  cdHeader.writeUInt16LE(20, 4);
  cdHeader.writeUInt16LE(20, 6);
  cdHeader.writeUInt16LE(8, 10);
  cdHeader.writeUInt32LE(compressed.length, 20);
  cdHeader.writeUInt32LE(docXml.length, 24);
  cdHeader.writeUInt16LE(fileNameBuf.length, 28);
  cdHeader.writeUInt32LE(0, 42);
  fileNameBuf.copy(cdHeader, 46);

  const cdOffset = localHeader.length + compressed.length;
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(1, 8);
  eocd.writeUInt16LE(1, 10);
  eocd.writeUInt32LE(cdHeader.length, 12);
  eocd.writeUInt32LE(cdOffset, 16);

  const docxBuffer = Buffer.concat([localHeader, compressed, cdHeader, eocd]);

  const form = new FormData();
  form.append('file', new Blob([docxBuffer], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), 'optical-book.docx');
  form.append('title', 'Optical Core Engineering Guide');
  form.append('course', 'NET-401');
  form.append('category', 'Course Book / Textbook');

  const uploadRes = await req('/api/documents/upload', {
    method: 'POST',
    headers: { Authorization: `Bearer ${trainerToken}` },
    body: form,
  });
  assert.equal(uploadRes.status, 201);
  const docxId = uploadRes.json.document.id;

  const readerRes = await req(`/api/documents/${docxId}/content`, {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert.equal(readerRes.status, 200);
  assert.match(readerRes.json.rawText, /Optical Core Routing/);
  assert.ok(readerRes.json.pages.length >= 1);
  assert.ok(readerRes.json.paragraphs.length >= 2);
  assert.ok(readerRes.json.flashcards.length >= 2);
  assert.ok(readerRes.json.slides.length >= 1);
});

test('13. Gmail Format Validation, Trainer CV Upload Application & Admin Approval', async () => {
  // Swapped name & invalid Gmail returns clear 400 validation error
  const badGmailRes = await req('/api/auth/google', {
    method: 'POST',
    body: JSON.stringify({
      name: 'flow1@gmail.com',
      email: 'kentiktest',
      role: 'student',
      requireGmail: true,
    }),
  });
  assert.equal(badGmailRes.status, 400);
  assert.match(badGmailRes.json.error, /Invalid Gmail|email/i);

  // Applicant submits Trainer application with uploaded CV on front page
  const cvForm = new FormData();
  cvForm.append('name', 'Dr. Hasan Mahmud');
  cvForm.append('username', 'hasan.cv');
  cvForm.append('email', 'hasan.mahmud@gmail.com');
  cvForm.append('phone', '+8801799999999');
  cvForm.append('password', 'TrainerCvPass123!');
  cvForm.append('credentials', 'Ph.D., CCIE');
  cvForm.append('cv', new Blob(['Resume of Dr. Hasan Mahmud - AI & Networking Lead'], { type: 'application/pdf' }), 'hasan-cv.pdf');

  const applyRes = await req('/api/auth/apply-trainer', {
    method: 'POST',
    body: cvForm,
  });
  assert.equal(applyRes.status, 201);
  const appId = applyRes.json.applicationId;

  // Admin sees application, downloads CV, and approves trainer
  const overviewRes = await req('/api/admin/overview', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(overviewRes.status, 200);
  assert.ok(overviewRes.json.trainerApplications.some((a) => a.id === appId));

  const cvDl = await req(`/api/admin/trainer-applications/${appId}/cv`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(cvDl.status, 200);

  const approveRes = await req(`/api/admin/trainer-applications/${appId}/approve`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(approveRes.status, 200);

  // Approved trainer can sign in using their chosen username
  const approvedLogin = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: 'hasan.cv', password: 'TrainerCvPass123!' }),
  });
  assert.equal(approvedLogin.status, 200);
  assert.equal(approvedLogin.json.user.role, 'trainer');
});

test('14. Website Banners, Profile Notice Board, Custom Doc Categories & Admin Full Removal', async () => {
  // Admin publishes a Website Banner declaration + notice
  const createNotice = await req('/api/admin/notices', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      title: 'Live Maintenance Window',
      message: 'All batches resume at 09:00 AM GMT+6 tomorrow.',
      severity: 'warning',
      showAsBanner: true,
      audience: 'all',
    }),
  });
  assert.equal(createNotice.status, 201);
  const noticeId = createNotice.json.notice.id;

  const publicNotices = await req('/api/notices');
  assert.equal(publicNotices.status, 200);
  assert.ok(publicNotices.json.banners.some((b) => b.id === noticeId));
  assert.ok(publicNotices.json.notices.some((n) => n.id === noticeId));

  // Upload document with custom course category
  const docForm = new FormData();
  docForm.append('file', new Blob(['Robotics telemetry handbook content'], { type: 'text/plain' }), 'robotics-handbook.txt');
  docForm.append('title', 'Robotics Telemetry Book');
  docForm.append('course', 'AI-402');
  docForm.append('courseCategory', 'Robotics & Edge AI');
  docForm.append('category', 'Course Book / Textbook');

  const docUpload = await req('/api/documents/upload', {
    method: 'POST',
    headers: { Authorization: `Bearer ${trainerToken}` },
    body: docForm,
  });
  assert.equal(docUpload.status, 201);
  assert.equal(docUpload.json.document.courseCategory, 'Robotics & Edge AI');
  const customDocId = docUpload.json.document.id;

  // Admin creates & removes secondary admin, removes document, session, video, course, notice
  const addSecAdmin = await req('/api/admin/users', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      role: 'admin',
      name: 'Ops Deputy Admin',
      email: 'deputy.admin@ngntc.edu',
      password: 'DeputyPass123!',
    }),
  });
  assert.equal(addSecAdmin.status, 201);
  const secAdminId = addSecAdmin.json.user.id;

  const delSecAdmin = await req(`/api/admin/users/${secAdminId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(delSecAdmin.status, 200);

  const delDoc = await req(`/api/admin/documents/${customDocId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(delDoc.status, 200);

  const delSess = await req('/api/admin/sessions/sess-103', {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(delSess.status, 200);

  const delNotice = await req(`/api/admin/notices/${noticeId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(delNotice.status, 200);
});
