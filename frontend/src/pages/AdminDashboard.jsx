import React, { useState, useEffect } from 'react';
import {
  Users,
  Briefcase,
  CreditCard,
  Send,
  Award,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Calendar,
  Search,
  Mail,
  Sparkles,
  Sliders,
  X,
  Layers,
  Cpu,
  Radio,
  FileText,
  RefreshCw,
  AlertCircle,
  UserPlus,
  Trash2,
  ShieldAlert,
  Megaphone,
  BookOpen,
  Video,
  Download,
  Check,
} from 'lucide-react';
import {
  INITIAL_STUDENTS_LIST,
  INITIAL_TRAINERS_LIST,
  INITIAL_PAYMENTS_LIST,
  INITIAL_EMAIL_DISPATCH_LOGS,
  CURRENT_ADMIN,
} from '../data/mockData';
import { apiRequest, getApiBase, getStoredToken } from '../lib/api';
import NoticeBoardPanel from '../components/NoticeBoardPanel';

const INITIAL_NEW_USER_FORM = {
  name: '',
  username: '',
  email: '',
  password: '',
  track: 'AI-301: Enterprise AI & Autonomous Network Intelligence',
  batch: 'Cohort Alpha',
  paymentStatus: 'Pending',
  title: 'Senior Network & AI Faculty Lead',
  department: 'AI & Next-Gen Networks',
  credentials: 'CCIE #49284, Ph.D.',
  assignedCourses: 'AI-301, NET-401',
};

export default function AdminDashboard({ onUpdateStudentAccess, currentUser, onOpenAdminLogin, onNoticesChanged }) {
  const [activeTab, setActiveTab] = useState('students');
  const [students, setStudents] = useState(INITIAL_STUDENTS_LIST);
  const [trainers, setTrainers] = useState(INITIAL_TRAINERS_LIST);
  const [allUsers, setAllUsers] = useState([]);
  const [documentsList, setDocumentsList] = useState([]);
  const [coursesList, setCoursesList] = useState([]);
  const [videosList, setVideosList] = useState([]);
  const [sessionsList, setSessionsList] = useState([]);
  const [noticesList, setNoticesList] = useState([]);
  const [trainerApps, setTrainerApps] = useState([]);
  const [payments, setPayments] = useState(INITIAL_PAYMENTS_LIST);
  const [emailLogs, setEmailLogs] = useState(INITIAL_EMAIL_DISPATCH_LOGS);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [studentSearch, setStudentSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('All');
  const [selectedStudentForAccess, setSelectedStudentForAccess] = useState(null);
  const [selectedPaymentForExtension, setSelectedPaymentForExtension] = useState(null);
  const [extensionDays, setExtensionDays] = useState(7);
  const [addUserRole, setAddUserRole] = useState(null);
  const [newUserForm, setNewUserForm] = useState(INITIAL_NEW_USER_FORM);
  const [userToRemove, setUserToRemove] = useState(null);
  const [itemToRemove, setItemToRemove] = useState(null);
  const [submittingUserAction, setSubmittingUserAction] = useState(false);

  const [noticeForm, setNoticeForm] = useState({
    title: '',
    message: '',
    severity: 'info',
    showAsBanner: true,
    audience: 'all',
  });

  const [broadcastForm, setBroadcastForm] = useState({
    audience: 'all-students',
    subject: 'Platform Update: New Autonomous AIOps Lab Sandboxes Deployed',
    message: 'We have updated the cloud GPU cluster with PyTorch 2.4 and Kafka 3.8 line-rate streaming pipelines. Check your assigned resources.',
    priority: 'Normal',
  });

  const [autoPaymentReminders, setAutoPaymentReminders] = useState(true);
  const [autoCertNotifications] = useState(true);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const fetchOverview = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await apiRequest('/admin/overview');
      if (Array.isArray(data.students)) setStudents(data.students);
      if (Array.isArray(data.trainers)) setTrainers(data.trainers);
      if (Array.isArray(data.allUsers)) setAllUsers(data.allUsers);
      if (Array.isArray(data.documents)) setDocumentsList(data.documents);
      if (Array.isArray(data.courses)) setCoursesList(data.courses);
      if (Array.isArray(data.videos)) setVideosList(data.videos);
      if (Array.isArray(data.sessions)) setSessionsList(data.sessions);
      if (Array.isArray(data.notices)) setNoticesList(data.notices);
      if (Array.isArray(data.trainerApplications)) setTrainerApps(data.trainerApplications);
      if (Array.isArray(data.payments)) setPayments(data.payments);
      if (Array.isArray(data.emailLogs)) setEmailLogs(data.emailLogs);
    } catch (err) {
      setErrorMsg(err.message || 'Sign in as Master Admin to manage live data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, [currentUser?.id]);

  const handleToggleAccessOption = async (studentId, optionKey) => {
    const target = students.find((s) => s.id === studentId);
    if (!target) return;

    const updatedOptions = {
      ...target.accessOptions,
      [optionKey]: !target.accessOptions[optionKey],
    };

    try {
      await apiRequest('/admin/students/access-options', {
        method: 'POST',
        body: JSON.stringify({ studentId, accessOptions: updatedOptions }),
      });

      setStudents((prev) =>
        prev.map((s) => (s.id === studentId ? { ...s, accessOptions: updatedOptions } : s))
      );
      if (selectedStudentForAccess?.id === studentId) {
        setSelectedStudentForAccess((prev) => ({ ...prev, accessOptions: updatedOptions }));
      }
      if (onUpdateStudentAccess) {
        onUpdateStudentAccess(studentId, updatedOptions);
      }
      showToast(`Permissions saved to database: ${optionKey} updated.`);
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  };

  const handleExtendDueDate = async (e) => {
    e.preventDefault();
    if (!selectedPaymentForExtension) return;

    try {
      const data = await apiRequest('/admin/payments/extend-due', {
        method: 'POST',
        body: JSON.stringify({
          invoiceId: selectedPaymentForExtension.invoiceId,
          extensionDays,
        }),
      });

      setPayments((prev) =>
        prev.map((p) =>
          p.invoiceId === selectedPaymentForExtension.invoiceId
            ? { ...p, dueDate: data.revisedDueDate, status: 'Pending' }
            : p
        )
      );
      setStudents((prev) =>
        prev.map((s) =>
          s.id === selectedPaymentForExtension.studentId
            ? { ...s, dueDate: data.revisedDueDate, paymentStatus: 'Pending' }
            : s
        )
      );
      if (data.emailLog) setEmailLogs((prev) => [data.emailLog, ...prev]);

      showToast(`Due date extended by +${extensionDays} days. Notification sent.`);
      setSelectedPaymentForExtension(null);
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  };

  const handleMarkAsPaid = async (invoiceId) => {
    const pmt = payments.find((p) => p.invoiceId === invoiceId);
    if (!pmt) return;

    try {
      const data = await apiRequest('/admin/payments/mark-paid', {
        method: 'POST',
        body: JSON.stringify({ invoiceId }),
      });

      setPayments((prev) =>
        prev.map((p) => (p.invoiceId === invoiceId ? { ...p, status: 'Paid', paidDate: data.paidDate } : p))
      );
      const fullAccess = {
        gpuSandbox: true,
        p4SwitchLab: true,
        videoVault: true,
        examVouchers: true,
        downloadVault: true,
      };
      setStudents((prev) =>
        prev.map((s) =>
          s.id === pmt.studentId ? { ...s, paymentStatus: 'Paid', dueAmount: '$0', accessOptions: fullAccess } : s
        )
      );
      if (data.emailLog) setEmailLogs((prev) => [data.emailLog, ...prev]);
      showToast(`Invoice ${invoiceId} settled. Student resources unlocked.`);
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  };

  const handleSendPaymentReminder = async (payment) => {
    try {
      const data = await apiRequest('/admin/payments/remind', {
        method: 'POST',
        body: JSON.stringify({ invoiceId: payment.invoiceId }),
      });
      setPayments((prev) =>
        prev.map((p) => (p.invoiceId === payment.invoiceId ? { ...p, remindersSent: p.remindersSent + 1 } : p))
      );
      if (data.emailLog) setEmailLogs((prev) => [data.emailLog, ...prev]);
      showToast(`Payment reminder sent to ${payment.studentEmail}.`);
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  };

  const handleBulkSweepReminders = async () => {
    try {
      const data = await apiRequest('/admin/payments/remind', {
        method: 'POST',
        body: JSON.stringify({ sweepAll: true }),
      });
      await fetchOverview();
      showToast(`Bulk sweep executed: ${data.remindersDispatched || 0} reminders dispatched.`);
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  };

  const handleSendBroadcast = async (e) => {
    e.preventDefault();
    try {
      const data = await apiRequest('/admin/broadcast', {
        method: 'POST',
        body: JSON.stringify(broadcastForm),
      });
      if (data.emailLog) setEmailLogs((prev) => [data.emailLog, ...prev]);
      showToast(`Broadcast dispatched to ${data.sentCount} registered email addresses.`);
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  };

  const handleSendCertNotification = async (student) => {
    const certTitle = student.certificationsEarned?.length > 0
      ? student.certificationsEarned[0]
      : 'NGNTC Certified Next-Gen Network Architect (NGN-CNA)';
    try {
      const data = await apiRequest('/admin/notifications/certification', {
        method: 'POST',
        body: JSON.stringify({ studentId: student.id, certificationTitle: certTitle }),
      });
      if (data.emailLog) setEmailLogs((prev) => [data.emailLog, ...prev]);
      showToast(`Certification email sent to ${student.email}.`);
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  };

  const openAddUserModal = (role) => {
    setNewUserForm(INITIAL_NEW_USER_FORM);
    setAddUserRole(role);
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!addUserRole) return;
    setSubmittingUserAction(true);
    try {
      const data = await apiRequest('/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          role: addUserRole,
          ...newUserForm,
        }),
      });
      await fetchOverview();
      setAddUserRole(null);
      showToast(data.message || `${addUserRole === 'trainer' ? 'Trainer' : 'Student'} added successfully.`);
    } catch (err) {
      showToast(`Error: ${err.message}`);
    } finally {
      setSubmittingUserAction(false);
    }
  };

  const handleConfirmRemoveUser = async () => {
    if (!userToRemove) return;
    setSubmittingUserAction(true);
    try {
      const data = await apiRequest(`/admin/users/${encodeURIComponent(userToRemove.id)}`, {
        method: 'DELETE',
      });
      await fetchOverview();
      setUserToRemove(null);
      showToast(data.message || 'User removed from platform.');
    } catch (err) {
      showToast(`Error: ${err.message}`);
    } finally {
      setSubmittingUserAction(false);
    }
  };

  const handleConfirmDeleteItem = async () => {
    if (!itemToRemove) return;
    setSubmittingUserAction(true);
    try {
      const data = await apiRequest(`/admin/${itemToRemove.endpoint}/${encodeURIComponent(itemToRemove.id)}`, {
        method: 'DELETE',
      });
      await fetchOverview();
      if (itemToRemove.endpoint === 'notices') onNoticesChanged?.();
      setItemToRemove(null);
      showToast(data.message || `${itemToRemove.kind} removed.`);
    } catch (err) {
      showToast(`Error: ${err.message}`);
    } finally {
      setSubmittingUserAction(false);
    }
  };

  const handleCreateNotice = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/notices', {
        method: 'POST',
        body: JSON.stringify({
          ...noticeForm,
          kind: noticeForm.showAsBanner ? 'banner' : 'notice',
        }),
      });
      setNoticeForm({ title: '', message: '', severity: 'info', showAsBanner: true, audience: 'all' });
      await fetchOverview();
      onNoticesChanged?.();
      showToast('Declaration banner & notice published live!');
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  };

  const handleToggleNoticeBanner = async (notice) => {
    try {
      await apiRequest(`/admin/notices/${notice.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ showAsBanner: !notice.showAsBanner }),
      });
      await fetchOverview();
      onNoticesChanged?.();
      showToast(notice.showAsBanner ? 'Removed from website top banner.' : 'Activated on website top banner.');
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  };

  const handleApproveTrainerApp = async (appId) => {
    try {
      const data = await apiRequest(`/admin/trainer-applications/${appId}/approve`, { method: 'POST' });
      await fetchOverview();
      showToast(data.message || 'Trainer application approved!');
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  };

  const handleDownloadCv = async (app) => {
    try {
      const resp = await fetch(`${getApiBase()}/admin/trainer-applications/${app.id}/cv`, {
        headers: { Authorization: `Bearer ${getStoredToken()}` },
      });
      if (!resp.ok) throw new Error('Unable to download CV file.');
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = app.cvOriginalName || `${app.id}-cv.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  };

  const filteredStudents = students.filter(
    (s) =>
      s.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
      s.email.toLowerCase().includes(studentSearch.toLowerCase()) ||
      s.id.toLowerCase().includes(studentSearch.toLowerCase())
  );

  const filteredPayments = payments.filter((p) => (paymentFilter === 'All' ? true : p.status === paymentFilter));

  const totalRevenue = payments
    .filter((p) => p.status === 'Paid')
    .reduce((acc, p) => acc + parseInt(String(p.amount).replace('$', ''), 10), 0);

  const pendingAmount = payments
    .filter((p) => p.status !== 'Paid')
    .reduce((acc, p) => acc + parseInt(String(p.amount).replace('$', ''), 10), 0);

  const adminDisplay = currentUser?.role === 'admin' ? currentUser : CURRENT_ADMIN;

  return (
    <div className="space-y-6">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-xl bg-cyan-950 border border-cyan-500 text-cyan-200 text-xs font-mono shadow-2xl flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-cyan-400 flex-shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs font-mono flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <div className="flex items-center gap-2">
            {currentUser?.role !== 'admin' && onOpenAdminLogin && (
              <button
                onClick={onOpenAdminLogin}
                className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold cursor-pointer"
              >
                Sign In as Admin
              </button>
            )}
            <button onClick={fetchOverview} className="px-3 py-1.5 rounded-lg bg-rose-900/60 hover:bg-rose-800 cursor-pointer">
              Retry
            </button>
          </div>
        </div>
      )}

      <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-cyan-950/40 border border-cyan-500/20 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <div className="relative">
            <img
              src={adminDisplay.avatar}
              alt={adminDisplay.name}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover ring-2 ring-cyan-500/50 shadow-2xl"
            />
            <span className="absolute -bottom-1 -right-1 p-1 bg-cyan-500 rounded-lg text-slate-950 font-bold" title="Chancellor Clear">
              <ShieldCheck className="w-4 h-4" />
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-white">
                Admin Operations &amp; Management Center
              </h1>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-950 text-cyan-400 border border-cyan-800">
                MASTER ADMIN
              </span>
            </div>
            <p className="text-xs sm:text-sm text-cyan-300 font-medium">
              {adminDisplay.name} • {adminDisplay.title || 'Director of Operations'}
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-slate-400 pt-1">
              <span>Clearance: Level-5 Master Superadmin</span>
              <span>•</span>
              <button onClick={fetchOverview} className="text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer">
                <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
                <span>Sync Live DB</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-slate-950/80 p-1.5 rounded-xl border border-slate-800 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('students')}
            className={`px-3 py-2 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'students' ? 'bg-cyan-500 text-slate-950 font-bold shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Students &amp; Access ({students.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('trainers')}
            className={`px-3 py-2 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'trainers' ? 'bg-cyan-500 text-slate-950 font-bold shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Trainers ({trainers.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('content')}
            className={`px-3 py-2 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'content' ? 'bg-cyan-500 text-slate-950 font-bold shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Content, Schedules &amp; Users</span>
          </button>

          <button
            onClick={() => setActiveTab('payments')}
            className={`px-3 py-2 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'payments' ? 'bg-cyan-500 text-slate-950 font-bold shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Payments ({payments.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('notifications')}
            className={`px-3 py-2 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'notifications' ? 'bg-cyan-500 text-slate-950 font-bold shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Megaphone className="w-3.5 h-3.5" />
            <span>Banners, Notices &amp; Email</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 font-mono">
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <span className="text-[10px] uppercase text-slate-500 block">Total Students</span>
          <span className="text-xl font-bold text-white">{students.length}</span>
          <span className="text-[10px] text-cyan-400 block mt-0.5">Live DB Synced</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <span className="text-[10px] uppercase text-slate-500 block">Faculty Trainers</span>
          <span className="text-xl font-bold text-purple-400">{trainers.length} Active</span>
          <span className="text-[10px] text-slate-400 block mt-0.5">4 Flagship Tracks</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <span className="text-[10px] uppercase text-slate-500 block">Revenue Collected</span>
          <span className="text-xl font-bold text-emerald-400">${totalRevenue.toLocaleString()}</span>
          <span className="text-[10px] text-emerald-400 block mt-0.5">PCI-DSS Gateway</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-rose-500/30">
          <span className="text-[10px] uppercase text-slate-500 block">Pending / Overdue</span>
          <span className="text-xl font-bold text-rose-400">${pendingAmount.toLocaleString()}</span>
          <span className="text-[10px] text-rose-300 block mt-0.5">
            {payments.filter((p) => p.status !== 'Paid').length} Outstanding
          </span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <span className="text-[10px] uppercase text-slate-500 block">Auto-Reminders</span>
          <span className={`text-xl font-bold ${autoPaymentReminders ? 'text-emerald-400' : 'text-slate-400'}`}>
            {autoPaymentReminders ? 'ACTIVE' : 'PAUSED'}
          </span>
          <span className="text-[10px] text-slate-400 block mt-0.5">Daily 09:00 AM Cron</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <span className="text-[10px] uppercase text-slate-500 block">Cert Auto-Dispatch</span>
          <span className={`text-xl font-bold ${autoCertNotifications ? 'text-cyan-400' : 'text-slate-400'}`}>
            ENABLED
          </span>
          <span className="text-[10px] text-slate-400 block mt-0.5">Instant on Exam Pass</span>
        </div>
      </div>

      {activeTab === 'students' && (
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-cyan-400" />
                Student Roster &amp; Resource Access Governance
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Grant or restrict access to GPU Cloud Sandboxes, P4 Hardware Switch Labs, Video Lectures, and Exam Vouchers.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search students, emails, IDs..."
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>

              <button
                onClick={() => openAddUserModal('student')}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Add Student</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Student &amp; Credentials</th>
                  <th className="py-3 px-4">Enrolled Track &amp; Batch</th>
                  <th className="py-3 px-4">Payment Status</th>
                  <th className="py-3 px-4">Active Defined Access Options</th>
                  <th className="py-3 px-4 text-right">Admin Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filteredStudents.map((std) => (
                  <tr key={std.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={std.avatar}
                          alt={std.name}
                          className="w-9 h-9 rounded-full object-cover ring-1 ring-slate-700"
                        />
                        <div>
                          <div className="flex items-center gap-1.5 font-bold text-white">
                            <span>{std.name}</span>
                            {std.email.includes('@gmail.com') && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-blue-950 text-blue-400 border border-blue-800">
                                Gmail
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] font-mono text-slate-400 block">{std.email}</span>
                          <span className="text-[10px] font-mono text-cyan-400">ID: {std.id}</span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="text-slate-200 font-medium block truncate max-w-xs">{std.enrolledTrack}</span>
                      <span className="text-[10px] font-mono text-slate-500">{std.batch} • Joined {std.registeredDate}</span>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="space-y-0.5 font-mono">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${
                            std.paymentStatus === 'Paid'
                              ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                              : std.paymentStatus === 'Pending'
                              ? 'bg-amber-950 text-amber-400 border border-amber-800'
                              : 'bg-rose-950 text-rose-400 border border-rose-800'
                          }`}
                        >
                          {std.paymentStatus}
                        </span>
                        {std.paymentStatus !== 'Paid' && (
                          <span className="text-[10px] text-slate-400 block">
                            Due: {std.dueAmount} by {std.dueDate}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1 max-w-xs font-mono text-[9px]">
                        <span className={`px-1.5 py-0.5 rounded border ${std.accessOptions.gpuSandbox ? 'bg-cyan-950 text-cyan-300 border-cyan-800' : 'bg-slate-950 text-slate-600 border-slate-800 line-through'}`}>
                          GPU Sandbox
                        </span>
                        <span className={`px-1.5 py-0.5 rounded border ${std.accessOptions.p4SwitchLab ? 'bg-cyan-950 text-cyan-300 border-cyan-800' : 'bg-slate-950 text-slate-600 border-slate-800 line-through'}`}>
                          P4 Lab
                        </span>
                        <span className={`px-1.5 py-0.5 rounded border ${std.accessOptions.videoVault ? 'bg-purple-950 text-purple-300 border-purple-800' : 'bg-slate-950 text-slate-600 border-slate-800 line-through'}`}>
                          Video Vault
                        </span>
                        <span className={`px-1.5 py-0.5 rounded border ${std.accessOptions.examVouchers ? 'bg-emerald-950 text-emerald-300 border-emerald-800' : 'bg-slate-950 text-slate-600 border-slate-800 line-through'}`}>
                          Exam Vouchers
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setSelectedStudentForAccess(std)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-400 font-mono text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                          title="Define / Toggle Allowed Resources"
                        >
                          <Sliders className="w-3 h-3" />
                          <span>Define Access</span>
                        </button>

                        <button
                          onClick={() => handleSendCertNotification(std)}
                          className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 font-mono text-[11px] cursor-pointer"
                          title="Send Course Completion / Certificate Email"
                        >
                          <Award className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => setUserToRemove({ ...std, role: 'student' })}
                          className="px-2 py-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-900/60 text-rose-400 border border-rose-800/60 font-mono text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                          title={`Remove student ${std.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'trainers' && (
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-white flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-purple-400" />
                Faculty &amp; Trainer Management ({trainers.length} Active Leads)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Manage lead instructors, approve faculty credentials, and assign cohort tracks.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => openAddUserModal('trainer')}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Add Trainer</span>
              </button>
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(`${window.location.origin}/?code=FACULTY-INVITE-2026`);
                  showToast('Faculty invitation link copied to clipboard.');
                }}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-2 cursor-pointer shadow"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Copy Faculty Invite Link</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {trainers.map((trn) => (
              <div key={trn.id} className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3.5">
                    <img src={trn.avatar} alt={trn.name} className="w-12 h-12 rounded-xl object-cover ring-2 ring-purple-500/40" />
                    <div>
                      <h3 className="text-sm font-bold text-white">{trn.name}</h3>
                      <p className="text-xs text-purple-300 font-mono">{trn.id}</p>
                      <p className="text-[11px] text-slate-400">{trn.department}</p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-950 text-emerald-400 border border-emerald-800">
                    {trn.status}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800/80 font-mono text-[11px] space-y-1">
                  <div className="flex justify-between text-slate-400">
                    <span>Credentials:</span>
                    <span className="text-white truncate max-w-xs">{trn.credentials}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Students Trained:</span>
                    <span className="text-cyan-400 font-bold">{Number(trn.studentsTrained || 0).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Assigned Courses:</span>
                    <span className="text-slate-200">{(trn.assignedCourses || []).join(', ')}</span>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between border-t border-slate-800 text-xs gap-2">
                  <span className="text-amber-400 font-mono text-[11px]">★ {trn.rating} Student Rating</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setBroadcastForm((prev) => ({ ...prev, audience: 'all-trainers', subject: `Direct Message for ${trn.name}` }));
                        setActiveTab('notifications');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <Mail className="w-3 h-3 text-cyan-400" />
                      <span>Message</span>
                    </button>
                    <button
                      onClick={() => setUserToRemove({ ...trn, role: 'trainer' })}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-900/60 text-rose-400 border border-rose-800/60 text-xs font-mono flex items-center gap-1 cursor-pointer transition-colors"
                      title={`Remove trainer ${trn.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-6 border-t border-slate-800 space-y-4">
            <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-cyan-400" />
              Trainer CV / Resume Applications ({trainerApps.length})
            </h3>
            {trainerApps.length === 0 ? (
              <p className="text-xs text-slate-400">No trainer CV applications uploaded yet.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {trainerApps.map((app) => (
                  <div key={app.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <strong className="text-white text-sm block">{app.name}</strong>
                        <span className="text-slate-400 font-mono text-[11px] block">
                          @{app.username} • {app.email} {app.phone ? `• ${app.phone}` : ''}
                        </span>
                        <span className="text-purple-400 text-[11px] block mt-0.5">{app.credentials}</span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                          app.status === 'Approved'
                            ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                            : 'bg-amber-950 text-amber-400 border border-amber-800'
                        }`}
                      >
                        {app.status}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between font-mono text-[11px]">
                      <span className="truncate text-slate-300">CV: {app.cvOriginalName} ({app.cvSize})</span>
                      <button
                        type="button"
                        onClick={() => handleDownloadCv(app)}
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-400 flex items-center gap-1 cursor-pointer flex-shrink-0"
                      >
                        <Download className="w-3 h-3" /> CV
                      </button>
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      {app.status !== 'Approved' && (
                        <button
                          type="button"
                          onClick={() => handleApproveTrainerApp(app.id)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> Approve Trainer
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setItemToRemove({
                            kind: 'Trainer Application',
                            id: app.id,
                            label: `${app.name} (${app.cvOriginalName})`,
                            endpoint: 'trainer-applications',
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-900/60 text-rose-400 border border-rose-800/60 font-mono flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'content' && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-cyan-400" />
                  All Platform Users ({allUsers.length}) — Add &amp; Remove Any User
                </h2>
                <p className="text-xs text-slate-400">
                  Manage students, trainers, and administrators across the platform.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => openAddUserModal('student')}
                  className="px-3 py-1.5 rounded-xl bg-cyan-500 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Add Student
                </button>
                <button
                  onClick={() => openAddUserModal('trainer')}
                  className="px-3 py-1.5 rounded-xl bg-purple-600 text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Add Trainer
                </button>
                <button
                  onClick={() => openAddUserModal('admin')}
                  className="px-3 py-1.5 rounded-xl bg-amber-600 text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Add Admin
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-800 max-h-72 overflow-y-auto text-xs">
              {allUsers.map((u) => (
                <div key={u.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <span className="font-bold text-white mr-2">{u.name}</span>
                    <span className="text-cyan-400 font-mono mr-2">@{u.username}</span>
                    <span className="text-slate-400 font-mono">{u.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 font-mono uppercase text-[10px]">
                      {u.role}
                    </span>
                    {u.id !== currentUser?.id && (
                      <button
                        type="button"
                        onClick={() => setUserToRemove(u)}
                        className="px-2.5 py-1 rounded-lg bg-rose-950/70 hover:bg-rose-900/60 text-rose-400 border border-rose-800/60 font-mono text-[11px] flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <h3 className="text-sm font-mono font-bold uppercase text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-rose-400" />
                Live Class Schedules ({sessionsList.length})
              </h3>
              <div className="divide-y divide-slate-800 max-h-64 overflow-y-auto text-xs">
                {sessionsList.map((s) => (
                  <div key={s.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <strong className="text-white block truncate">{s.title}</strong>
                      <span className="text-[11px] font-mono text-slate-400">
                        {s.instructor} • {s.date} ({s.time})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setItemToRemove({
                          kind: 'Live Schedule',
                          id: s.id,
                          label: s.title,
                          endpoint: 'sessions',
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-rose-950/70 hover:bg-rose-900/60 text-rose-400 border border-rose-800/60 font-mono text-[11px] flex items-center gap-1 cursor-pointer flex-shrink-0"
                    >
                      <Trash2 className="w-3 h-3" /> Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <h3 className="text-sm font-mono font-bold uppercase text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-cyan-400" />
                Courses ({coursesList.length})
              </h3>
              <div className="divide-y divide-slate-800 max-h-64 overflow-y-auto text-xs">
                {coursesList.map((c) => (
                  <div key={c.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <strong className="text-white block truncate">{c.code}: {c.title}</strong>
                      <span className="text-[11px] font-mono text-slate-400">
                        {c.scheduleStatus} • {c.instructor} • {c.price}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setItemToRemove({
                          kind: 'Course',
                          id: c.id,
                          label: `${c.code}: ${c.title}`,
                          endpoint: 'courses',
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-rose-950/70 hover:bg-rose-900/60 text-rose-400 border border-rose-800/60 font-mono text-[11px] flex items-center gap-1 cursor-pointer flex-shrink-0"
                    >
                      <Trash2 className="w-3 h-3" /> Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <h3 className="text-sm font-mono font-bold uppercase text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-400" />
                Uploaded Books &amp; Documents ({documentsList.length})
              </h3>
              <div className="divide-y divide-slate-800 max-h-64 overflow-y-auto text-xs">
                {documentsList.map((d) => (
                  <div key={d.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <strong className="text-white block truncate">{d.title}</strong>
                      <span className="text-[11px] font-mono text-slate-400">
                        {d.course} • {d.courseCategory || d.category} • {d.size}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setItemToRemove({
                          kind: 'Document Material',
                          id: d.id,
                          label: d.title,
                          endpoint: 'documents',
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-rose-950/70 hover:bg-rose-900/60 text-rose-400 border border-rose-800/60 font-mono text-[11px] flex items-center gap-1 cursor-pointer flex-shrink-0"
                    >
                      <Trash2 className="w-3 h-3" /> Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <h3 className="text-sm font-mono font-bold uppercase text-white flex items-center gap-2">
                <Video className="w-4 h-4 text-purple-400" />
                Video Lectures ({videosList.length})
              </h3>
              <div className="divide-y divide-slate-800 max-h-64 overflow-y-auto text-xs">
                {videosList.map((v) => (
                  <div key={v.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <strong className="text-white block truncate">{v.title}</strong>
                      <span className="text-[11px] font-mono text-slate-400">
                        {v.course} • {v.duration}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setItemToRemove({
                          kind: 'Video Lecture',
                          id: v.id,
                          label: v.title,
                          endpoint: 'videos',
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-rose-950/70 hover:bg-rose-900/60 text-rose-400 border border-rose-800/60 font-mono text-[11px] flex items-center gap-1 cursor-pointer flex-shrink-0"
                    >
                      <Trash2 className="w-3 h-3" /> Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'payments' && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-white">
                  Automated Payment Due Notification Dispatcher
                </h3>
              </div>
              <p className="text-xs text-slate-400">
                Scans daily at 09:00 AM for tuition fees approaching due date or overdue, dispatching reminders to registered emails.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  setAutoPaymentReminders(!autoPaymentReminders);
                  showToast(autoPaymentReminders ? 'Automated reminder cron paused.' : 'Automated reminder cron active.');
                }}
                className={`px-4 py-2 rounded-xl border text-xs font-mono font-bold flex items-center gap-2 transition-all cursor-pointer ${
                  autoPaymentReminders ? 'bg-emerald-950 text-emerald-300 border-emerald-700' : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{autoPaymentReminders ? 'Auto-Notification: ON' : 'Auto-Notification: PAUSED'}</span>
              </button>

              <button
                onClick={handleBulkSweepReminders}
                className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold font-mono flex items-center gap-2 cursor-pointer shadow transition-all"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send Reminders to All Due</span>
              </button>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-white flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-cyan-400" />
                Tuition Transactions, Dues &amp; Invoices
              </h2>

              <div className="flex items-center gap-2">
                {['All', 'Paid', 'Pending', 'Overdue'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setPaymentFilter(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                      paymentFilter === st ? 'bg-cyan-500 text-slate-950' : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Invoice ID</th>
                    <th className="py-3 px-4">Student &amp; Registered Email</th>
                    <th className="py-3 px-4">Track &amp; Amount</th>
                    <th className="py-3 px-4">Due Date</th>
                    <th className="py-3 px-4">Status &amp; Reminders</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {filteredPayments.map((pmt) => (
                    <tr key={pmt.invoiceId} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3.5 px-4 font-mono text-cyan-400 font-bold">{pmt.invoiceId}</td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-white">{pmt.studentName}</div>
                        <div className="text-[11px] font-mono text-slate-400">{pmt.studentEmail}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono">
                        <span className="text-slate-200 block">{pmt.courseCode}</span>
                        <span className="text-emerald-400 font-bold text-sm">{pmt.amount}</span>
                      </td>
                      <td className="py-3.5 px-4 font-mono">
                        <span className={pmt.status === 'Overdue' ? 'text-rose-400 font-bold' : 'text-slate-300'}>{pmt.dueDate}</span>
                        {pmt.status === 'Overdue' && <span className="text-[10px] text-rose-400 block font-bold">● OVERDUE</span>}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                            pmt.status === 'Paid'
                              ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                              : pmt.status === 'Pending'
                              ? 'bg-amber-950 text-amber-400 border border-amber-800'
                              : 'bg-rose-950 text-rose-400 border border-rose-800'
                          }`}
                        >
                          {pmt.status}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400 block mt-0.5">
                          Reminders sent: {pmt.remindersSent}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2 font-mono text-[11px]">
                          {pmt.status !== 'Paid' ? (
                            <>
                              <button
                                onClick={() => handleSendPaymentReminder(pmt)}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 cursor-pointer"
                              >
                                Send Reminder
                              </button>
                              <button
                                onClick={() => setSelectedPaymentForExtension(pmt)}
                                className="px-2.5 py-1.5 rounded-lg bg-cyan-950 hover:bg-cyan-900 text-cyan-300 border border-cyan-800 cursor-pointer"
                              >
                                Extend Due Date
                              </button>
                              <button
                                onClick={() => handleMarkAsPaid(pmt.invoiceId)}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border border-emerald-800 cursor-pointer"
                              >
                                Mark Paid
                              </button>
                            </>
                          ) : (
                            <span className="text-emerald-400 text-xs flex items-center gap-1 font-bold">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Settled
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-white flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-cyan-400" />
                Publish Website Banner Declaration &amp; Notice Board Post
              </h2>
              <form onSubmit={handleCreateNotice} className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-400 font-mono mb-1">Declaration / Notice Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Holiday Notice or New Scholarship Batch"
                    value={noticeForm.title}
                    onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-mono mb-1">Declaration Message</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Enter text to show on the website banner and every profile's Notice Board..."
                    value={noticeForm.message}
                    onChange={(e) => setNoticeForm({ ...noticeForm, message: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 font-mono mb-1">Audience</label>
                    <select
                      value={noticeForm.audience}
                      onChange={(e) => setNoticeForm({ ...noticeForm, audience: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200"
                    >
                      <option value="all">Everyone (Website + All Profiles)</option>
                      <option value="student">Students Only</option>
                      <option value="trainer">Trainers Only</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-400 font-mono mb-1">Banner Severity</label>
                    <select
                      value={noticeForm.severity}
                      onChange={(e) => setNoticeForm({ ...noticeForm, severity: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200"
                    >
                      <option value="info">Info / Announcement</option>
                      <option value="success">Success / Good News</option>
                      <option value="warning">Important Reminder</option>
                      <option value="urgent">Urgent Alert</option>
                    </select>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-300 font-mono cursor-pointer">
                  <input
                    type="checkbox"
                    checked={noticeForm.showAsBanner}
                    onChange={(e) => setNoticeForm({ ...noticeForm, showAsBanner: e.target.checked })}
                  />
                  <span>Display prominently as Website Top Announcement Banner</span>
                </label>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  Publish Declaration / Notice
                </button>
              </form>
            </div>

            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <h3 className="text-sm font-mono font-bold uppercase text-white">
                Manage Active Banners &amp; Notices ({noticesList.length})
              </h3>
              <div className="divide-y divide-slate-800 max-h-72 overflow-y-auto text-xs">
                {noticesList.map((n) => (
                  <div key={n.id} className="py-2.5 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <strong className="text-white block">{n.title}</strong>
                      <p className="text-slate-400 line-clamp-2 text-[11px]">{n.message}</p>
                      <span className="text-[10px] font-mono text-cyan-400">
                        Audience: {n.audience} • Banner: {n.showAsBanner ? 'ON' : 'OFF'}
                      </span>
                    </div>
                    <div className="flex flex-col gap-1 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleNoticeBanner(n)}
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-400 text-[10px] font-mono cursor-pointer"
                      >
                        {n.showAsBanner ? 'Hide Banner' : 'Show Banner'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setItemToRemove({
                            kind: 'Banner / Notice',
                            id: n.id,
                            label: n.title,
                            endpoint: 'notices',
                          })
                        }
                        className="px-2 py-1 rounded bg-rose-950/70 text-rose-400 border border-rose-800/60 text-[10px] font-mono cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <NoticeBoardPanel title="Admin Profile Notice Board" />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <Send className="w-4 h-4 text-cyan-400" />
              Broadcast Any Update to Registered Emails
            </h2>
            <p className="text-xs text-slate-400">
              Deliver urgent announcements, syllabus changes, and system updates to all student and faculty inboxes.
            </p>

            <form onSubmit={handleSendBroadcast} className="space-y-3 pt-2 text-xs">
              <div>
                <label className="block text-slate-400 font-mono mb-1">Target Audience</label>
                <select
                  value={broadcastForm.audience}
                  onChange={(e) => setBroadcastForm({ ...broadcastForm, audience: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
                >
                  <option value="all-students">All Registered Students ({students.length} recipients)</option>
                  <option value="all-trainers">All Faculty Trainers ({trainers.length} recipients)</option>
                  <option value="everyone">Entire Academy Community</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 font-mono mb-1">Email Subject Line</label>
                <input
                  type="text"
                  value={broadcastForm.subject}
                  onChange={(e) => setBroadcastForm({ ...broadcastForm, subject: e.target.value })}
                  required
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-mono mb-1">Update Message Body</label>
                <textarea
                  rows={4}
                  value={broadcastForm.message}
                  onChange={(e) => setBroadcastForm({ ...broadcastForm, message: e.target.value })}
                  required
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-cyan-950 transition-all"
              >
                <Send className="w-4 h-4" />
                <span>Dispatch Update to Registered Emails</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-white flex items-center gap-2">
                  <Mail className="w-4 h-4 text-emerald-400" />
                  Live Registered Email Dispatch Logs
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Persisted audit trail of payment alerts, course completion certificates, and announcements.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-slate-950 text-slate-300 text-[10px] font-mono border border-slate-800">
                SMTP Audit Log Active
              </span>
            </div>

            <div className="divide-y divide-slate-800 max-h-[460px] overflow-y-auto">
              {emailLogs.map((log) => (
                <div key={log.id} className="py-3.5 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.2 rounded text-[9px] font-bold uppercase ${
                          log.type === 'certification'
                            ? 'bg-purple-950 text-purple-400 border border-purple-800'
                            : log.type === 'payment-reminder'
                            ? 'bg-amber-950 text-amber-400 border border-amber-800'
                            : 'bg-cyan-950 text-cyan-400 border border-cyan-800'
                        }`}
                      >
                        {log.type}
                      </span>
                      <span className="text-white font-bold">{log.recipientName}</span>
                      <span className="text-slate-400">({log.recipient})</span>
                    </div>
                    <span className="text-slate-500">{log.time}</span>
                  </div>

                  <p className="text-slate-200 font-medium pl-1">{log.subject}</p>

                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 pl-1">
                    <span className="text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> {log.status}
                    </span>
                    <span>Relay: {log.provider}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        </div>
      )}

      {selectedStudentForAccess && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="relative w-full max-w-lg rounded-2xl bg-slate-900 border border-cyan-500/40 p-6 sm:p-7 shadow-2xl space-y-5 text-slate-100">
            <button
              onClick={() => setSelectedStudentForAccess(null)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-cyan-950 border border-cyan-800 text-cyan-400 text-xs font-mono">
                <Sliders className="w-3.5 h-3.5" />
                <span>Defined Resource Access Governance</span>
              </div>
              <h3 className="text-lg font-bold text-white">Define Access Options for {selectedStudentForAccess.name}</h3>
              <p className="text-xs text-slate-400">
                ID: <span className="font-mono text-cyan-400">{selectedStudentForAccess.id}</span> • {selectedStudentForAccess.email}
              </p>
            </div>

            <div className="space-y-3 pt-2 font-mono text-xs">
              {[
                { key: 'gpuSandbox', label: 'Dedicated GPU Cloud Sandbox', desc: '8x A100 GPU pod allocation', icon: Cpu, color: 'text-purple-400' },
                { key: 'p4SwitchLab', label: 'P4 BMv2 Virtual Switch Appliance', desc: 'Hardware packet forwarding sandbox', icon: Layers, color: 'text-cyan-400' },
                { key: 'videoVault', label: '4K DRM Video Lecture Vault', desc: 'Watermarked recorded lectures', icon: Radio, color: 'text-rose-400' },
                { key: 'examVouchers', label: 'Proctored Certification Exam Vouchers', desc: 'Official NGN-CNA exam attempts', icon: Award, color: 'text-amber-400' },
                { key: 'downloadVault', label: 'Architecture Blueprints & PCAP Vault', desc: 'AES-256 encrypted manuals', icon: FileText, color: 'text-blue-400' },
              ].map((opt) => {
                const Icon = opt.icon;
                const enabled = selectedStudentForAccess.accessOptions[opt.key];
                return (
                  <div key={opt.key} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <Icon className={`w-4 h-4 ${opt.color}`} />
                        <span className="font-bold text-white">{opt.label}</span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5">{opt.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleAccessOption(selectedStudentForAccess.id, opt.key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        enabled ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-500'
                      }`}
                    >
                      {enabled ? 'ENABLED' : 'LOCKED'}
                    </button>
                  </div>
                );
              })}
            </div>

            <button
              onClick={() => setSelectedStudentForAccess(null)}
              className="w-full py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs cursor-pointer transition-colors shadow"
            >
              Done &amp; Save Permission Rules
            </button>
          </div>
        </div>
      )}

      {selectedPaymentForExtension && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="relative w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-6 sm:p-7 shadow-2xl space-y-5 text-slate-100">
            <button
              onClick={() => setSelectedPaymentForExtension(null)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-950 border border-amber-800 text-amber-400 text-xs font-mono">
                <Calendar className="w-3.5 h-3.5" />
                <span>Grace Period &amp; Due Date Extension</span>
              </div>
              <h3 className="text-lg font-bold text-white">Extend Payment Due Date</h3>
              <p className="text-xs text-slate-400">
                Invoice <strong className="text-white">{selectedPaymentForExtension.invoiceId}</strong> for {selectedPaymentForExtension.studentName}
              </p>
            </div>

            <form onSubmit={handleExtendDueDate} className="space-y-4 text-xs font-mono">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <div className="flex justify-between text-slate-400">
                  <span>Current Due Date:</span>
                  <span className="text-white font-bold">{selectedPaymentForExtension.dueDate}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Amount Due:</span>
                  <span className="text-emerald-400 font-bold">{selectedPaymentForExtension.amount}</span>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Select Days to Add:</label>
                <div className="grid grid-cols-4 gap-2">
                  {[7, 14, 21, 30].map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setExtensionDays(days)}
                      className={`py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        extensionDays === days
                          ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                          : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      +{days} Days
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-cyan-500 hover:from-amber-400 hover:to-cyan-400 text-slate-950 font-bold text-xs cursor-pointer shadow-md transition-all"
              >
                Confirm Extension (+{extensionDays} Days)
              </button>
            </form>
          </div>
        </div>
      )}

      {addUserRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-lg rounded-2xl bg-slate-900 border border-cyan-500/40 p-6 sm:p-7 shadow-2xl space-y-5 text-slate-100 my-8">
            <button
              onClick={() => setAddUserRole(null)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-cyan-950 border border-cyan-800 text-cyan-400 text-xs font-mono">
                <UserPlus className="w-3.5 h-3.5" />
                <span>Master Admin User Provisioning</span>
              </div>
              <h3 className="text-lg font-bold text-white">
                {addUserRole === 'trainer' ? 'Add New Faculty Trainer' : 'Add New Student Account'}
              </h3>
              <p className="text-xs text-slate-400">
                Create credentials directly in PostgreSQL/SQLite with immediate portal access.
              </p>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 font-mono mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder={addUserRole === 'trainer' ? 'Dr. Tariq Hasan' : 'Amina Chowdhury'}
                    value={newUserForm.name}
                    onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-mono mb-1">Username</label>
                  <input
                    type="text"
                    placeholder="auto if blank"
                    value={newUserForm.username}
                    onChange={(e) => setNewUserForm({ ...newUserForm, username: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-mono mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    placeholder={addUserRole === 'trainer' ? 'trainer@ngntc.edu' : 'student@gmail.com'}
                    value={newUserForm.email}
                    onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-mono mb-1">Initial Password (min 6 chars)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="••••••••"
                  value={newUserForm.password}
                  onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>

              {addUserRole === 'student' ? (
                <>
                  <div>
                    <label className="block text-slate-400 font-mono mb-1">Enrolled Track</label>
                    <select
                      value={newUserForm.track}
                      onChange={(e) => setNewUserForm({ ...newUserForm, track: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
                    >
                      <option value="AI-301: Enterprise AI & Autonomous Network Intelligence">AI-301: Enterprise AI &amp; Autonomous Network Intelligence</option>
                      <option value="NET-401: Next-Gen Software-Defined Networking & 5G/6G Core">NET-401: Next-Gen Software-Defined Networking &amp; 5G/6G Core</option>
                      <option value="SYS-501: Hyper-Scale Cloud Systems & Kubernetes Engineering">SYS-501: Hyper-Scale Cloud Systems &amp; Kubernetes Engineering</option>
                      <option value="SEC-601: Offensive Cyber Defense & Zero-Trust Architecture">SEC-601: Offensive Cyber Defense &amp; Zero-Trust Architecture</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-400 font-mono mb-1">Cohort / Batch</label>
                      <input
                        type="text"
                        value={newUserForm.batch}
                        onChange={(e) => setNewUserForm({ ...newUserForm, batch: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 font-mono mb-1">Tuition Status</label>
                      <select
                        value={newUserForm.paymentStatus}
                        onChange={(e) => setNewUserForm({ ...newUserForm, paymentStatus: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Paid">Paid</option>
                      </select>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-400 font-mono mb-1">Professional Title</label>
                      <input
                        type="text"
                        value={newUserForm.title}
                        onChange={(e) => setNewUserForm({ ...newUserForm, title: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 font-mono mb-1">Department</label>
                      <input
                        type="text"
                        value={newUserForm.department}
                        onChange={(e) => setNewUserForm({ ...newUserForm, department: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-400 font-mono mb-1">Credentials</label>
                      <input
                        type="text"
                        value={newUserForm.credentials}
                        onChange={(e) => setNewUserForm({ ...newUserForm, credentials: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 font-mono mb-1">Assigned Courses</label>
                      <input
                        type="text"
                        placeholder="AI-301, NET-401"
                        value={newUserForm.assignedCourses}
                        onChange={(e) => setNewUserForm({ ...newUserForm, assignedCourses: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                      />
                    </div>
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={submittingUserAction}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-50 text-slate-950 font-bold text-xs cursor-pointer shadow-md transition-all"
              >
                {submittingUserAction
                  ? 'Saving to Database...'
                  : addUserRole === 'trainer'
                  ? 'Create Faculty Trainer Account'
                  : addUserRole === 'admin'
                  ? 'Create Administrator Account'
                  : 'Create Student Account'}
              </button>
            </form>
          </div>
        </div>
      )}

      {itemToRemove && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="relative w-full max-w-md rounded-2xl bg-slate-900 border border-rose-500/40 p-6 shadow-2xl space-y-4 text-slate-100">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-rose-950 border border-rose-800 text-rose-400">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Remove {itemToRemove.kind}?</h3>
                <p className="text-xs text-slate-400 font-mono">{itemToRemove.id}</p>
              </div>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Permanently remove <strong className="text-white">{itemToRemove.label}</strong> from the platform?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setItemToRemove(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submittingUserAction}
                onClick={handleConfirmDeleteItem}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{submittingUserAction ? 'Removing...' : 'Confirm Remove'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {userToRemove && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="relative w-full max-w-md rounded-2xl bg-slate-900 border border-rose-500/40 p-6 shadow-2xl space-y-4 text-slate-100">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-rose-950 border border-rose-800 text-rose-400">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  Remove {userToRemove.role === 'trainer' ? 'Trainer' : 'Student'}?
                </h3>
                <p className="text-xs text-slate-400 font-mono">{userToRemove.id}</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              This will permanently remove <strong className="text-white">{userToRemove.name}</strong> ({userToRemove.email}) and their enrollments/invoices from the database.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setUserToRemove(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submittingUserAction}
                onClick={handleConfirmRemoveUser}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{submittingUserAction ? 'Removing...' : 'Confirm Remove'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
