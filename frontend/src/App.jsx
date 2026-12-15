import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Courses from './pages/Courses';
import LiveClass from './pages/LiveClass';
import VideoLectures from './pages/VideoLectures';
import ExamPortal from './pages/ExamPortal';
import StudentProfile from './pages/StudentProfile';
import DocumentsVault from './pages/DocumentsVault';
import Payments from './pages/Payments';
import AdminSecurity from './pages/AdminSecurity';
import TrainerStudio from './pages/TrainerStudio';
import AssignedResources from './pages/AssignedResources';
import AdminDashboard from './pages/AdminDashboard';
import JoinLinkModal from './components/JoinLinkModal';
import AuthModal from './components/AuthModal';
import { COURSES, CURRENT_STUDENT } from './data/mockData';
import { apiRequest, getStoredToken, setStoredToken } from './lib/api';

const DEMO_SWITCH_ENABLED = import.meta.env.VITE_ENABLE_DEMO_SWITCHER !== 'false';
const LIGHT_THEMES = new Set(['white', 'royal', 'emerald', 'light']);

export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('ngntc_theme_v2') || 'white');
  const [currentRole, setCurrentRole] = useState('student');
  const [currentUser, setCurrentUser] = useState(CURRENT_STUDENT);
  const [studentAccessOptions, setStudentAccessOptions] = useState({
    gpuSandbox: true,
    p4SwitchLab: true,
    videoVault: true,
    examVouchers: true,
    downloadVault: true,
  });

  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(COURSES[0]);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [initialInviteCode, setInitialInviteCode] = useState('');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('signin');

  const openAuthModal = (mode = 'signin') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  // Sync theme with DOM attributes
  useEffect(() => {
    const normalizedTheme = theme === 'light' ? 'white' : theme;
    document.documentElement.setAttribute('data-theme', normalizedTheme);
    document.documentElement.setAttribute('data-theme-mode', LIGHT_THEMES.has(normalizedTheme) ? 'light' : 'dark');
    localStorage.setItem('ngntc_theme_v2', normalizedTheme);
  }, [theme]);

  // Restore real session from JWT token or bootstrap demo token if demo mode enabled
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const codeParam = params.get('code');
    if (codeParam) {
      setInitialInviteCode(window.location.href);
      setIsJoinModalOpen(true);
    }

    const token = getStoredToken();
    if (token) {
      apiRequest('/auth/me')
        .then((res) => {
          if (res.user) {
            setCurrentUser(res.user);
            setCurrentRole(res.user.role);
            if (res.user.accessOptions) {
              setStudentAccessOptions(res.user.accessOptions);
            }
          }
        })
        .catch(() => {
          setStoredToken('');
        });
    } else if (DEMO_SWITCH_ENABLED) {
      apiRequest('/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify({ role: 'student' }),
      })
        .then((res) => {
          if (res.token && res.user) {
            setStoredToken(res.token);
            setCurrentUser(res.user);
            setCurrentRole(res.user.role);
            if (res.user.accessOptions) {
              setStudentAccessOptions(res.user.accessOptions);
            }
          }
        })
        .catch(() => {});
    }
  }, []);

  const handleAuthSuccess = (userData, role) => {
    setCurrentUser(userData);
    setCurrentRole(role);
    if (userData?.accessOptions) {
      setStudentAccessOptions(userData.accessOptions);
    }
    if (role === 'admin') {
      setActiveTab('admin-dashboard');
    } else if (role === 'trainer') {
      setActiveTab('trainer-studio');
    } else {
      setActiveTab('dashboard');
    }
  };

  const handleDemoSwitch = async (role) => {
    try {
      const res = await apiRequest('/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify({ role }),
      });
      if (res.token && res.user) {
        setStoredToken(res.token);
        handleAuthSuccess(res.user, res.user.role);
      }
    } catch {
      setIsAuthModalOpen(true);
    }
  };

  const handleSignOut = () => {
    setStoredToken('');
    setCurrentUser({ id: 'GUEST', name: 'Guest User', email: '', role: 'student', avatar: CURRENT_STUDENT.avatar });
    setCurrentRole('student');
    openAuthModal('signin');
  };

  const handleJoinSuccess = () => {
    setActiveTab('assigned-resources');
  };

  return (
    <div className="min-h-screen ngntc-app-shell flex flex-col font-sans transition-colors duration-300">
      <Navbar
        onMenuToggle={() => setSidebarOpen(!sidebarOpen)}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        theme={theme}
        setTheme={setTheme}
        currentUser={currentUser}
        currentRole={currentRole}
        onOpenAuthModal={(mode = 'signin') => openAuthModal(mode)}
        onOpenJoinModal={() => setIsJoinModalOpen(true)}
        onSignOut={handleSignOut}
      />

      <div className="flex flex-1">
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          isOpen={sidebarOpen}
          setIsOpen={setSidebarOpen}
          currentRole={currentRole}
        />

        <main className="flex-1 lg:pl-64 min-w-0 flex flex-col justify-between">
          <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
            {DEMO_SWITCH_ENABLED && (
              <div className="mb-6 p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">Active Persona:</span>
                  <span
                    className={`px-2 py-0.5 rounded font-bold uppercase ${
                      currentRole === 'admin'
                        ? 'bg-amber-950 text-amber-400 border border-amber-800'
                        : currentRole === 'trainer'
                        ? 'bg-purple-950 text-purple-400 border border-purple-800'
                        : 'bg-cyan-950 text-cyan-400 border border-cyan-800'
                    }`}
                  >
                    {currentRole}: {currentUser.name}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-500 mr-1">Switch:</span>

                  <button
                    onClick={() => handleDemoSwitch('student')}
                    className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                      currentRole === 'student'
                        ? 'bg-cyan-500 text-slate-950 font-bold shadow'
                        : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                    }`}
                  >
                    Student (Alex)
                  </button>

                  <button
                    onClick={() => handleDemoSwitch('trainer')}
                    className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                      currentRole === 'trainer'
                        ? 'bg-purple-500 text-white font-bold shadow'
                        : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                    }`}
                  >
                    Trainer (Dr. Elena)
                  </button>

                  <button
                    onClick={() => handleDemoSwitch('admin')}
                    className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                      currentRole === 'admin'
                        ? 'bg-amber-500 text-slate-950 font-bold shadow'
                        : 'bg-slate-950 text-amber-400 hover:text-amber-300 border border-amber-800/60'
                    }`}
                  >
                    ★ Master Admin
                  </button>

                  <div className="w-[1px] h-4 bg-slate-800 mx-1 hidden sm:block" />

                  <button
                    onClick={() => setIsJoinModalOpen(true)}
                    className="px-2.5 py-1 rounded-lg bg-cyan-950 hover:bg-cyan-900 text-cyan-400 border border-cyan-800 cursor-pointer text-[11px]"
                  >
                    🔗 Join Link
                  </button>

                  <button
                    onClick={() => openAuthModal('signup-student')}
                    className="px-2.5 py-1 rounded-lg bg-purple-950 hover:bg-purple-900 text-purple-300 border border-purple-800 cursor-pointer text-[11px]"
                  >
                    + Sign Up (Gmail)
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'dashboard' && (
              <Dashboard
                setActiveTab={setActiveTab}
                setSelectedCourse={setSelectedCourse}
                currentUser={currentUser}
              />
            )}

            {activeTab === 'admin-dashboard' && (
              <AdminDashboard
                currentUser={currentUser}
                onUpdateStudentAccess={(_id, newOptions) => setStudentAccessOptions(newOptions)}
                onOpenAdminLogin={() => openAuthModal('signin')}
              />
            )}

            {activeTab === 'assigned-resources' && (
              <AssignedResources
                onOpenInviteModal={() => setIsJoinModalOpen(true)}
                accessOptions={studentAccessOptions}
                currentUser={currentUser}
                setActiveTab={setActiveTab}
              />
            )}

            {activeTab === 'trainer-studio' && (
              <TrainerStudio
                currentUser={currentUser}
                setActiveTab={setActiveTab}
              />
            )}

            {activeTab === 'courses' && (
              <Courses
                setActiveTab={setActiveTab}
                selectedCourse={selectedCourse}
                setSelectedCourse={setSelectedCourse}
              />
            )}

            {activeTab === 'live' && <LiveClass currentUser={currentUser} />}

            {activeTab === 'videos' && <VideoLectures currentUser={currentUser} />}

            {activeTab === 'exams' && <ExamPortal setActiveTab={setActiveTab} />}

            {activeTab === 'profile' && <StudentProfile currentUser={currentUser} />}

            {activeTab === 'documents' && <DocumentsVault />}

            {activeTab === 'payments' && <Payments currentUser={currentUser} />}

            {activeTab === 'admin-security' && <AdminSecurity />}
          </div>

          <footer className="mt-12 border-t border-slate-900 bg-slate-950/90 py-6 px-4 sm:px-8 text-xs text-slate-500 font-mono flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <img src="/ngntc-symbol.svg" alt="NGNTC" className="w-5 h-5" />
              <span>Next Generation Network Training Centre (NGNTC) © 2026. All rights reserved.</span>
            </div>
            <div className="flex items-center gap-4 text-[11px]">
              <span className="text-emerald-400">Zero-Trust Verified</span>
              <span>•</span>
              <span className="text-amber-400">Live API &amp; DB Connected</span>
              <span>•</span>
              <span className="text-cyan-400">Theme: {theme}</span>
            </div>
          </footer>
        </main>
      </div>

      <JoinLinkModal
        isOpen={isJoinModalOpen}
        onClose={() => setIsJoinModalOpen(false)}
        onJoinSuccess={handleJoinSuccess}
        initialCode={initialInviteCode}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
        initialMode={authModalMode}
      />
    </div>
  );
}
