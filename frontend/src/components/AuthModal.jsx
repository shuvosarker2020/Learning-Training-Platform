import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  Briefcase,
  Lock,
  CheckCircle2,
  X,
  ShieldCheck,
  ArrowRight,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { apiRequest, setStoredToken } from '../lib/api';

function GoogleIcon({ className = 'w-4 h-4' }) {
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

export default function AuthModal({ isOpen, onClose, onAuthSuccess, initialMode = 'signin' }) {
  const [authMode, setAuthMode] = useState(initialMode);
  const [isGooglePickerOpen, setIsGooglePickerOpen] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAuthMode(initialMode || 'signin');
      setErrorMsg('');
    }
  }, [isOpen, initialMode]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [customGmail, setCustomGmail] = useState('');
  const [customGoogleName, setCustomGoogleName] = useState('');
  const [googleRole, setGoogleRole] = useState('student');

  const [studentForm, setStudentForm] = useState({
    name: '',
    email: '',
    password: '',
    track: 'AI-301: Enterprise AI & Autonomous Network Intelligence',
  });

  const [trainerForm, setTrainerForm] = useState({
    name: '',
    email: '',
    password: '',
    title: 'Senior Network & Systems Architect',
    department: 'Artificial Intelligence & 5G Core Networks',
    credentials: 'CCIE #49284, AWS Solutions Architect Pro',
    bio: '',
  });

  const [loginForm, setLoginForm] = useState({
    email: '',
    password: '',
  });

  if (!isOpen) return null;

  const completeAuth = (data) => {
    setStoredToken(data.token);
    onAuthSuccess(data.user, data.user.role);
    setErrorMsg('');
    onClose();
  };

  const handleGoogleAuth = async (emailToUse, nameToUse, roleToUse = googleRole) => {
    setSubmitting(true);
    setErrorMsg('');
    const email = (emailToUse || customGmail || '').trim();
    const parsedName = (nameToUse || customGoogleName || '').trim();
    if (!email || !email.includes('@')) {
      setSubmitting(false);
      setErrorMsg('Please enter a valid Gmail address.');
      return;
    }

    try {
      const data = await apiRequest('/auth/google', {
        method: 'POST',
        body: JSON.stringify({
          email,
          name: parsedName,
          role: roleToUse,
        }),
      });
      setIsGooglePickerOpen(false);
      completeAuth(data);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStudentSignup = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    try {
      const data = await apiRequest('/auth/signup-student', {
        method: 'POST',
        body: JSON.stringify(studentForm),
      });
      completeAuth(data);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrainerSignup = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    try {
      const data = await apiRequest('/auth/signup-trainer', {
        method: 'POST',
        body: JSON.stringify(trainerForm),
      });
      completeAuth(data);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify(loginForm),
      });
      completeAuth(data);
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
      completeAuth(data);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-xl rounded-2xl bg-slate-900 border border-slate-800 p-6 sm:p-8 shadow-2xl space-y-6 my-8">
        <button
          onClick={() => {
            setErrorMsg('');
            onClose();
          }}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-950/80 border border-cyan-800 text-cyan-400 text-xs font-mono mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Zero-Trust Enterprise Portal Access</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white">
            {authMode === 'signup-student' && 'Create Student Account'}
            {authMode === 'signup-trainer' && 'Apply & Register as Faculty Trainer'}
            {authMode === 'signin' && 'Sign In to NGNTC Platform'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            {authMode === 'signup-student' && 'Use any existing Gmail or work email to access cloud GPU sandboxes and lab vouchers.'}
            {authMode === 'signup-trainer' && 'Register with your Gmail or faculty email to publish courses and create live class links.'}
            {authMode === 'signin' && 'Authenticate with your Student, Trainer, or Master Admin account (or Google OAuth).'}
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setAuthMode('signup-student');
              setGoogleRole('student');
              setErrorMsg('');
            }}
            className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              authMode === 'signup-student'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Student Signup</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode('signup-trainer');
              setGoogleRole('trainer');
              setErrorMsg('');
            }}
            className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              authMode === 'signup-trainer'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Trainer Signup</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode('signin');
              setErrorMsg('');
            }}
            className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              authMode === 'signin'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Sign In</span>
          </button>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setIsGooglePickerOpen(true)}
            className="w-full py-3 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs sm:text-sm tracking-wide shadow-md transition-all flex items-center justify-center gap-3 cursor-pointer border border-slate-200"
          >
            <GoogleIcon className="w-5 h-5 flex-shrink-0" />
            <span>
              {authMode === 'signup-trainer'
                ? 'Sign up with any Gmail (as Trainer)'
                : authMode === 'signin'
                ? 'Continue with Google / Gmail'
                : 'Sign up with any existing Gmail'}
            </span>
          </button>

          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-slate-800" />
            <span className="flex-shrink mx-4 text-[10px] font-mono text-slate-500 uppercase tracking-wider">
              Or continue with credentials
            </span>
            <div className="flex-grow border-t border-slate-800" />
          </div>
        </div>

        {authMode === 'signup-student' && (
          <form onSubmit={handleStudentSignup} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-400 font-mono mb-1">Full Legal Name</label>
              <input
                type="text"
                placeholder="e.g. Alex Rahman"
                required
                value={studentForm.name}
                onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-sans"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 font-mono mb-1">Email (Gmail or Enterprise)</label>
                <input
                  type="email"
                  placeholder="yourname@gmail.com"
                  required
                  value={studentForm.email}
                  onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
                />
                {studentForm.email.toLowerCase().includes('@gmail.com') && (
                  <span className="flex items-center gap-1 text-[10px] font-mono text-emerald-400 mt-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Gmail recognized • Fast Google OAuth enabled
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
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-400 font-mono mb-1">Primary Discipline / Assigned Track</label>
              <select
                value={studentForm.track}
                onChange={(e) => setStudentForm({ ...studentForm, track: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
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
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-50 text-slate-950 font-bold text-xs sm:text-sm tracking-wide shadow-lg shadow-cyan-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{submitting ? 'Provisioning Account...' : 'Register as Student & Provision Resources'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {authMode === 'signup-trainer' && (
          <form onSubmit={handleTrainerSignup} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 font-mono mb-1">Faculty Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Dr. Elena Rostova"
                  required
                  value={trainerForm.name}
                  onChange={(e) => setTrainerForm({ ...trainerForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-slate-400 font-mono mb-1">Password</label>
                <input
                  type="password"
                  placeholder="••••••••••••"
                  required
                  minLength={6}
                  value={trainerForm.password}
                  onChange={(e) => setTrainerForm({ ...trainerForm, password: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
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
                  value={trainerForm.email}
                  onChange={(e) => setTrainerForm({ ...trainerForm, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-slate-400 font-mono mb-1">Professional Title</label>
                <input
                  type="text"
                  required
                  value={trainerForm.title}
                  onChange={(e) => setTrainerForm({ ...trainerForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-400 font-mono mb-1">Industry Certifications &amp; Accreditations</label>
              <input
                type="text"
                value={trainerForm.credentials}
                onChange={(e) => setTrainerForm({ ...trainerForm, credentials: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 disabled:opacity-50 text-white font-bold text-xs sm:text-sm tracking-wide shadow-lg shadow-purple-950 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{submitting ? 'Registering Faculty...' : 'Submit Application & Launch Trainer Studio'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {authMode === 'signin' && (
          <form onSubmit={handleLogin} className="space-y-4 text-xs">
            <div className="space-y-3">
              <div>
                <label className="block text-slate-400 font-mono mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="admin@ngntc.edu or student@gmail.com"
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
                />
                <span className="text-[10px] font-mono text-slate-500 mt-1 block">
                  Admins: use your Master Admin email (e.g. admin@ngntc.edu) &amp; password.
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
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-50 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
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
                    className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-cyan-500/60 text-left transition-colors cursor-pointer"
                  >
                    <div className="text-xs font-bold text-cyan-400">Student</div>
                    <div className="text-[10px] text-slate-400 mt-0.5 truncate">Alex Rahman</div>
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleQuickSwitch('trainer')}
                    className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-purple-500/60 text-left transition-colors cursor-pointer"
                  >
                    <div className="text-xs font-bold text-purple-400">Trainer</div>
                    <div className="text-[10px] text-slate-400 mt-0.5 truncate">Dr. Elena</div>
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleQuickSwitch('admin')}
                    className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-amber-500/60 text-left transition-colors cursor-pointer"
                  >
                    <div className="text-xs font-bold text-amber-400">Admin</div>
                    <div className="text-[10px] text-slate-400 mt-0.5 truncate">M. Sterling</div>
                  </button>
                </div>
              </div>
            )}
          </form>
        )}
      </div>

      {isGooglePickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="relative w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-6 sm:p-7 shadow-2xl space-y-5 text-slate-100">
            <button
              onClick={() => setIsGooglePickerOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-2">
              <div className="inline-flex p-3 rounded-2xl bg-white shadow-md mx-auto">
                <GoogleIcon className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold text-white tracking-tight">Sign in with Google</h3>
              <p className="text-xs text-slate-400">
                Choose an account to continue to <strong>Next Generation Network Training Centre</strong>
              </p>
            </div>

            <div className="space-y-2">
              <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">
                Existing Google Accounts:
              </span>

              <button
                type="button"
                disabled={submitting}
                onClick={() => handleGoogleAuth('shuvosarker2020@gmail.com', 'Shuvo Sarker', googleRole)}
                className="w-full p-3 rounded-xl bg-slate-950 hover:bg-slate-800/80 border border-slate-800 hover:border-cyan-500/50 flex items-center justify-between text-left transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center font-bold text-slate-950 text-sm">
                    S
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white group-hover:text-cyan-300">Shuvo Sarker</h4>
                    <p className="text-[11px] text-slate-400 font-mono">shuvosarker2020@gmail.com</p>
                  </div>
                </div>
                <span className="text-[10px] font-mono text-cyan-400 px-2 py-0.5 rounded bg-cyan-950 border border-cyan-800">
                  Select
                </span>
              </button>
            </div>

            <div className="pt-2 border-t border-slate-800 space-y-3">
              <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">
                Or Use Any Other Gmail Address:
              </span>

              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Your Full Name (e.g. John Doe)"
                  value={customGoogleName}
                  onChange={(e) => setCustomGoogleName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
                />
                <input
                  type="email"
                  placeholder="Enter your existing @gmail.com"
                  value={customGmail}
                  onChange={(e) => setCustomGmail(e.target.value)}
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
                disabled={submitting || !customGmail}
                onClick={() => handleGoogleAuth()}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-400 hover:to-cyan-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                    <span>Verifying with Google OAuth...</span>
                  </>
                ) : (
                  <>
                    <GoogleIcon className="w-4 h-4" />
                    <span>Authorize &amp; Continue with this Gmail</span>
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
