import React, { useState, useEffect } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import SiteBannerBar from './components/SiteBannerBar';
import WelcomeScheduleBanner from './components/WelcomeScheduleBanner';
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
import LandingAuthGate from './components/LandingAuthGate';
import SupportChatWidget from './components/SupportChatWidget';
import { COURSES, CURRENT_STUDENT } from './data/mockData';
import { apiRequest, getStoredToken, setStoredToken } from './lib/api';

const DEMO_SWITCH_ENABLED = import.meta.env.VITE_ENABLE_DEMO_SWITCHER !== 'false';
const LIGHT_THEMES = new Set(['white', 'royal', 'emerald', 'light']);

export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('ngntc_theme_v2') || 'white');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authChecking, setAuthChecking] = useState(() => Boolean(getStoredToken()));
  const [currentRole, setCurrentRole] = useState('student');
  const [currentUser, setCurrentUser] = useState(null);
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
  const [authSuccessBanner, setAuthSuccessBanner] = useState('');
  const [noticeRefreshKey, setNoticeRefreshKey] = useState(0);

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
            setIsAuthenticated(true);
            if (res.user.accessOptions) {
              setStudentAccessOptions(res.user.accessOptions);
            }
            if (res.user.role === 'admin') {
              setActiveTab('admin-dashboard');
            } else if (res.user.role === 'trainer') {
              setActiveTab('trainer-studio');
            }
          }
        })
        .catch(() => {
          setStoredToken('');
          setIsAuthenticated(false);
          setCurrentUser(null);
        })
        .finally(() => {
          setAuthChecking(false);
        });
    } else {
      setAuthChecking(false);
    }
  }, []);

  const handleAuthSuccess = (userData, role, successBannerText = '') => {
    setCurrentUser(userData);
    setCurrentRole(role);
    setIsAuthenticated(true);
    setAuthChecking(false);
    setAuthSuccessBanner(
      successBannerText || `Signed in successfully! Welcome to NGNTC ULTRA AI, ${userData?.name}.`
    );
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
      openAuthModal('signin');
    }
  };

  const handleSignOut = () => {
    setStoredToken('');
    setIsAuthenticated(false);
    setCurrentUser(null);
    setCurrentRole('student');
    setActiveTab('dashboard');
  };

  const handleJoinSuccess = () => {
    setActiveTab('assigned-resources');
  };

  if (authChecking) {
    return (
      <div className="min-h-screen ngntc-app-shell flex items-center justify-center p-6">
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-2 shadow-lg">
          <img src="/ngntc-symbol.svg" alt="NGNTC" className="w-12 h-12 mx-auto" />
          <p className="text-xs font-mono text-slate-400">Verifying NGNTC ULTRA AI Session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !currentUser) {
    return (
      <>
        <LandingAuthGate
          onAuthSuccess={handleAuthSuccess}
          theme={theme}
          setTheme={setTheme}
          initialMode={codeParamHasValue(initialInviteCode) ? 'signup-student' : 'signin'}
        />
        <SupportChatWidget currentUser={null} />
      </>
    );
  }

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

      <SiteBannerBar refreshKey={noticeRefreshKey} />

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
            {authSuccessBanner && (
              <div className="mb-4 p-3.5 rounded-xl bg-emerald-950/80 border border-emerald-700 text-emerald-300 text-xs font-mono flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span>{authSuccessBanner}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setAuthSuccessBanner('')}
                  className="p-1 rounded hover:bg-black/20 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <WelcomeScheduleBanner currentUser={currentUser} />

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
                onNoticesChanged={() => setNoticeRefreshKey((k) => k + 1)}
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

      <SupportChatWidget currentUser={currentUser} />
    </div>
  );
}

function codeParamHasValue(val) {
  return Boolean(val && String(val).trim());
}
