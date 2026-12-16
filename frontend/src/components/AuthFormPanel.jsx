import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  Briefcase,
  Lock,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  Loader2,
  AlertCircle,
  X,
  UploadCloud,
  FileText,
} from 'lucide-react';
import { apiRequest, apiUpload, setStoredToken } from '../lib/api';

export function GoogleIcon({ className = 'w-4 h-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
    </svg>
  );
}

const DEMO_SWITCH_ENABLED = import.meta.env.VITE_ENABLE_DEMO_SWITCHER !== 'false';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function AuthFormPanel({
  initialMode = 'signin',
  isOpen = true,
  onAuthSuccess,
  onClose,
}) {
  const [authMode, setAuthMode] = useState(initialMode);
  const [isGooglePickerOpen, setIsGooglePickerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [googleError, setGoogleError] = useState('');

  const [customGmail, setCustomGmail] = useState('');
  const [customGoogleName, setCustomGoogleName] = useState('');
  const [googleRole, setGoogleRole] = useState('student');

  const [studentForm, setStudentForm] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    track: 'AI-301: Enterprise AI & Autonomous Network Intelligence',
  });

  const [trainerApplyForm, setTrainerApplyForm] = useState({
    name: '',
    username: '',
    email: '',
    phone: '',
    password: '',
    title: 'Senior Network & Systems Architect',
    department: 'Artificial Intelligence & 5G Core Networks',
    credentials: 'CCIE #49284, AWS Solutions Architect Pro',
    bio: '',
  });
  const [cvFile, setCvFile] = useState(null);

  const [loginForm, setLoginForm] = useState({
    identifier: '',
    password: '',
  });

  useEffect(() => {
    if (isOpen && initialMode) {
      setAuthMode(initialMode);
      setErrorMsg('');
      setGoogleError('');
    }
  }, [isOpen, initialMode]);

  const completeAuth = (data, bannerText) => {
    setStoredToken(data.token);
    setErrorMsg('');
    setSuccessMsg(bannerText);
    onAuthSuccess(data.user, data.user.role, bannerText);
    onClose?.();
  };

  const handleGoogleAuth = async (emailToUse, nameToUse, roleToUse = googleRole) => {
    setSubmitting(true);
    setGoogleError('');
    setErrorMsg('');
    const email = (emailToUse || customGmail || '').trim();
    const parsedName = (nameToUse || customGoogleName || '').trim();

    if (parsedName && parsedName.includes('@')) {
      setSubmitting(false);
      setGoogleError('You typed an email inside Full Name. Please enter your real Full Name in the Name box and your Gmail in the Gmail Address box.');
      return;
    }
    if (!parsedName || parsedName.length < 2) {
      setSubmitting(false);
      setGoogleError('Please enter your Full Name (at least 2 characters).');
      return;
    }
    if (!email || !EMAIL_REGEX.test(email) || !email.toLowerCase().endsWith('@gmail.com')) {
      setSubmitting(false);
      setGoogleError('Wrong Gmail information: Please enter a valid @gmail.com address (e.g. yourname@gmail.com).');
      return;
    }

    try {
      const data = await apiRequest('/auth/google', {
        method: 'POST',
        body: JSON.stringify({
          email,
          name: parsedName,
          role: roleToUse,
          requireGmail: true,
        }),
      });
      setIsGooglePickerOpen(false);
      const verb = data.isNewUser ? 'Gmail sign up successful' : 'Gmail sign in successful';
      completeAuth(data, `${verb}! Welcome to NGNTC ULTRA AI, ${data.user.name}.`);
    } catch (err) {
      setGoogleError(err.message || 'Gmail signup failed. Please check your information.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStudentSignup = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');
    if (!EMAIL_REGEX.test(studentForm.email.trim())) {
      setSubmitting(false);
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    try {
      const data = await apiRequest('/auth/signup-student', {
        method: 'POST',
        body: JSON.stringify(studentForm),
      });
      completeAuth(data, `Student sign up completed successfully! Welcome, ${data.user.name} (@${data.user.username}).`);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrainerCvApplication = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');

    if (!cvFile) {
      setSubmitting(false);
      setErrorMsg('If you want to apply as a trainer, please upload your CV / Resume file first.');
      return;
    }
    if (!EMAIL_REGEX.test(trainerApplyForm.email.trim())) {
      setSubmitting(false);
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('cv', cvFile);
      Object.entries(trainerApplyForm).forEach(([k, v]) => {
        if (v !== undefined && v !== null) formData.append(k, String(v));
      });

      const data = await apiUpload('/auth/apply-trainer', formData);
      setSuccessMsg(
        data.message || `Trainer application submitted with CV "${cvFile.name}"! Our team will review it shortly.`
      );
      setCvFile(null);
      setTrainerApplyForm({
        name: '',
        username: '',
        email: '',
        phone: '',
        password: '',
        title: 'Senior Network & Systems Architect',
        department: 'Artificial Intelligence & 5G Core Networks',
        credentials: 'CCIE #49284, AWS Solutions Architect Pro',
        bio: '',
      });
    } catch (err) {
      setErrorMsg(err.message || 'Failed to upload CV and submit trainer application.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          identifier: loginForm.identifier,
          password: loginForm.password,
        }),
      });
      completeAuth(data, `Sign in completed successfully! Welcome back, ${data.user.name}.`);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickSwitch = async (role) => {
    setSubmitting(true);
    setErrorMsg('');
    try {
      const data = await apiRequest('/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify({ role }),
      });
      completeAuth(data, `Signed in successfully as ${data.user.name}.`);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-950/80 border border-cyan-800 text-cyan-400 text-xs font-mono mb-2">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>NGNTC ULTRA AI Access Portal</span>
        </div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-white">
          {authMode === 'signin' && 'Sign In with Username or Email'}
          {authMode === 'signup-student' && 'Create Student Account'}
          {authMode === 'apply-trainer' && 'Apply as Trainer (Upload CV / Resume)'}
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          {authMode === 'signin' && 'Sign in using your username/password, email, or Gmail account.'}
          {authMode === 'signup-student' && 'Sign up with any valid Gmail or create a manual username & password.'}
          {authMode === 'apply-trainer' && 'If you want to apply as a trainer, please upload your resume / CV below.'}
        </p>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-800 text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-400" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-semibold">
        <button
          type="button"
          onClick={() => {
            setAuthMode('signin');
            setErrorMsg('');
            setSuccessMsg('');
          }}
          className={`py-2 px-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            authMode === 'signin'
              ? 'bg-cyan-500 text-slate-950 font-bold shadow'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Lock className="w-3.5 h-3.5" />
          <span>Sign In</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setAuthMode('signup-student');
            setGoogleRole('student');
            setErrorMsg('');
            setSuccessMsg('');
          }}
          className={`py-2 px-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            authMode === 'signup-student'
              ? 'bg-cyan-500 text-slate-950 font-bold shadow'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <GraduationCap className="w-3.5 h-3.5" />
          <span>Student Sign Up</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setAuthMode('apply-trainer');
            setGoogleRole('trainer');
            setErrorMsg('');
            setSuccessMsg('');
          }}
          className={`py-2 px-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            authMode === 'apply-trainer'
              ? 'bg-cyan-500 text-slate-950 font-bold shadow'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Briefcase className="w-3.5 h-3.5" />
          <span>Apply Trainer (CV)</span>
        </button>
      </div>

      {authMode !== 'apply-trainer' && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => {
              setGoogleError('');
              setIsGooglePickerOpen(true);
            }}
            className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs sm:text-sm tracking-wide shadow-sm transition-all flex items-center justify-center gap-3 cursor-pointer border border-slate-300"
          >
            <GoogleIcon className="w-5 h-5 flex-shrink-0" />
            <span>
              {authMode === 'signin' ? 'Continue with Gmail / Google' : 'Sign up with any existing Gmail'}
            </span>
          </button>

          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-slate-800" />
            <span className="flex-shrink mx-4 text-[10px] font-mono text-slate-500 uppercase tracking-wider">
              Or continue manually
            </span>
            <div className="flex-grow border-t border-slate-800" />
          </div>
        </div>
      )}

      {authMode === 'signin' && (
        <form onSubmit={handleLogin} className="space-y-4 text-xs">
          <div className="space-y-3">
            <div>
              <label className="block text-slate-400 font-mono mb-1">Username or Email Address</label>
              <input
                type="text"
                required
                placeholder="username (e.g. alex.rahman, admin) or email"
                value={loginForm.identifier}
                onChange={(e) => setLoginForm({ ...loginForm, identifier: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
              />
              <span className="text-[10px] font-mono text-slate-500 mt-1 block">
                Admins: sign in with username <strong>admin</strong> or <strong>admin@ngntc.edu</strong>.
              </span>
            </div>
            <div>
              <label className="block text-slate-400 font-mono mb-1">Password</label>
              <input
                type="password"
                required
                placeholder="••••••••••••"
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-50 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer shadow"
          >
            <span>{submitting ? 'Verifying Credentials...' : 'Sign In Securely'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          {DEMO_SWITCH_ENABLED && (
            <div className="pt-2 border-t border-slate-800 space-y-2">
              <span className="text-slate-400 font-mono text-[11px] block">
                Quick Persona Login (Staging/Demo Mode):
              </span>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleQuickSwitch('student')}
                  className="p-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-cyan-500/60 text-left transition-colors cursor-pointer"
                >
                  <div className="text-xs font-bold text-cyan-400">Student</div>
                  <div className="text-[10px] text-slate-400 truncate">Alex Rahman</div>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleQuickSwitch('trainer')}
                  className="p-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-purple-500/60 text-left transition-colors cursor-pointer"
                >
                  <div className="text-xs font-bold text-purple-400">Trainer</div>
                  <div className="text-[10px] text-slate-400 truncate">Dr. Elena</div>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleQuickSwitch('admin')}
                  className="p-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-amber-500/60 text-left transition-colors cursor-pointer"
                >
                  <div className="text-xs font-bold text-amber-400">Admin</div>
                  <div className="text-[10px] text-slate-400 truncate">M. Sterling</div>
                </button>
              </div>
            </div>
          )}
        </form>
      )}

      {authMode === 'signup-student' && (
        <form onSubmit={handleStudentSignup} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 font-mono mb-1">Full Legal Name</label>
              <input
                type="text"
                placeholder="e.g. Alex Rahman"
                required
                value={studentForm.name}
                onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-sans"
              />
            </div>
            <div>
              <label className="block text-slate-400 font-mono mb-1">Username (for Login)</label>
              <input
                type="text"
                placeholder="e.g. alex.rahman"
                required
                minLength={3}
                value={studentForm.username}
                onChange={(e) => setStudentForm({ ...studentForm, username: e.target.value })}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 font-mono mb-1">Email (Gmail or Work)</label>
              <input
                type="email"
                placeholder="yourname@gmail.com"
                required
                value={studentForm.email}
                onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
              />
              {studentForm.email.toLowerCase().includes('@gmail.com') && (
                <span className="flex items-center gap-1 text-[10px] font-mono text-emerald-400 mt-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Gmail recognized
                </span>
              )}
            </div>
            <div>
              <label className="block text-slate-400 font-mono mb-1">Password (min 6 chars)</label>
              <input
                type="password"
                placeholder="••••••••••••"
                required
                minLength={6}
                value={studentForm.password}
                onChange={(e) => setStudentForm({ ...studentForm, password: e.target.value })}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-400 font-mono mb-1">Primary Discipline / Assigned Track</label>
            <select
              value={studentForm.track}
              onChange={(e) => setStudentForm({ ...studentForm, track: e.target.value })}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              <option value="AI-301: Enterprise AI & Autonomous Network Intelligence">
                AI-301: Enterprise AI &amp; Autonomous Network Intelligence
              </option>
              <option value="NET-401: Next-Gen Software-Defined Networking & 5G/6G Core">
                NET-401: Next-Gen Software-Defined Networking &amp; 5G/6G Core
              </option>
              <option value="SYS-501: Hyper-Scale Cloud Systems & Kubernetes Engineering">
                SYS-501: Hyper-Scale Cloud Systems &amp; Kubernetes Engineering
              </option>
              <option value="SEC-601: Offensive Cyber Defense & Zero-Trust Architecture">
                SEC-601: Offensive Cyber Defense &amp; Zero-Trust Architecture
              </option>
            </select>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-50 text-slate-950 font-bold text-xs sm:text-sm tracking-wide shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{submitting ? 'Provisioning Account...' : 'Sign Up Manually & Enter Portal'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      )}

      {authMode === 'apply-trainer' && (
        <form onSubmit={handleTrainerCvApplication} className="space-y-3 text-xs">
          <div className="p-3 rounded-xl bg-purple-950/60 border border-purple-800 text-purple-300 text-[11px] font-medium">
            If you want to apply as a trainer, please complete your profile details and upload your Resume / CV below.
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 font-mono mb-1">Full Name</label>
              <input
                type="text"
                placeholder="e.g. Dr. Elena Rostova"
                required
                value={trainerApplyForm.name}
                onChange={(e) => setTrainerApplyForm({ ...trainerApplyForm, name: e.target.value })}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-slate-400 font-mono mb-1">Desired Username</label>
              <input
                type="text"
                placeholder="e.g. dr.elena"
                required
                minLength={3}
                value={trainerApplyForm.username}
                onChange={(e) => setTrainerApplyForm({ ...trainerApplyForm, username: e.target.value })}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 font-mono mb-1">Email (Gmail or Faculty)</label>
              <input
                type="email"
                placeholder="trainer@gmail.com"
                required
                value={trainerApplyForm.email}
                onChange={(e) => setTrainerApplyForm({ ...trainerApplyForm, email: e.target.value })}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-slate-400 font-mono mb-1">Phone / WhatsApp</label>
              <input
                type="text"
                placeholder="+88017..."
                value={trainerApplyForm.phone}
                onChange={(e) => setTrainerApplyForm({ ...trainerApplyForm, phone: e.target.value })}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 font-mono mb-1">Password (min 6 chars)</label>
              <input
                type="password"
                placeholder="••••••••••••"
                required
                minLength={6}
                value={trainerApplyForm.password}
                onChange={(e) => setTrainerApplyForm({ ...trainerApplyForm, password: e.target.value })}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-400 font-mono mb-1">Specialization / Certifications</label>
              <input
                type="text"
                value={trainerApplyForm.credentials}
                onChange={(e) => setTrainerApplyForm({ ...trainerApplyForm, credentials: e.target.value })}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-400 font-mono mb-1">Upload CV / Resume (PDF, DOC, DOCX, TXT)</label>
            <label className="flex items-center justify-between gap-3 p-3 rounded-xl border-2 border-dashed border-slate-700 hover:border-purple-500 bg-slate-950 cursor-pointer">
              <div className="flex items-center gap-2.5 min-w-0">
                {cvFile ? <FileText className="w-5 h-5 text-emerald-400 flex-shrink-0" /> : <UploadCloud className="w-5 h-5 text-purple-400 flex-shrink-0" />}
                <span className="text-xs text-slate-300 truncate">
                  {cvFile ? `${cvFile.name} (${(cvFile.size / 1024).toFixed(1)} KB)` : 'Click to choose your Resume / CV file...'}
                </span>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-purple-600 text-white font-bold text-[11px] flex-shrink-0">
                Browse CV
              </span>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.txt,.rtf"
                onChange={(e) => setCvFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 disabled:opacity-50 text-white font-bold text-xs sm:text-sm tracking-wide shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{submitting ? 'Uploading CV & Submitting...' : 'Submit Trainer Application & Upload CV'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      )}

      {isGooglePickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="relative w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-6 sm:p-7 shadow-2xl space-y-4 text-slate-100">
            <button
              onClick={() => {
                setGoogleError('');
                setIsGooglePickerOpen(false);
              }}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-2">
              <div className="inline-flex p-3 rounded-2xl bg-white shadow-md mx-auto">
                <GoogleIcon className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold text-white tracking-tight">Sign in with Gmail</h3>
              <p className="text-xs text-slate-400">
                Continue with any Gmail account to access <strong>Next Generation Network Training Centre</strong>
              </p>
            </div>

            {googleError && (
              <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-300 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{googleError}</span>
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 font-mono mb-1">Full Name (Required)</label>
                <input
                  type="text"
                  placeholder="e.g. John Doe"
                  value={customGoogleName}
                  onChange={(e) => {
                    setCustomGoogleName(e.target.value);
                    if (googleError) setGoogleError('');
                  }}
                  className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-slate-400 font-mono mb-1">Gmail Address (must end with @gmail.com)</label>
                <input
                  type="email"
                  placeholder="yourname@gmail.com"
                  value={customGmail}
                  onChange={(e) => {
                    setCustomGmail(e.target.value);
                    if (googleError) setGoogleError('');
                  }}
                  className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                <span className="text-slate-400 font-mono text-[11px]">Join As:</span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setGoogleRole('student')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      googleRole === 'student' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Student
                  </button>
                  <button
                    type="button"
                    onClick={() => setGoogleRole('trainer')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      googleRole === 'trainer' ? 'bg-purple-500 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Trainer
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={() => handleGoogleAuth()}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying Gmail Account...</span>
                  </>
                ) : (
                  <>
                    <GoogleIcon className="w-4 h-4" />
                    <span>Authorize &amp; Continue with Gmail</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
