import React, { useEffect, useState } from 'react';
import {
  FolderLock,
  ExternalLink,
  CheckCircle2,
  Sparkles,
  Video,
  Key,
  Lock,
} from 'lucide-react';
import { ASSIGNED_STUDENT_RESOURCES, CURRENT_STUDENT, UPCOMING_TRAININGS } from '../data/mockData';
import { apiRequest, getStoredToken } from '../lib/api';

export default function AssignedResources({ onOpenInviteModal, accessOptions, currentUser, setActiveTab }) {
  const [resources, setResources] = useState(
    ASSIGNED_STUDENT_RESOURCES.map((r) => ({ ...r, allowed: true }))
  );
  const [liveSession, setLiveSession] = useState(UPCOMING_TRAININGS[0]);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    apiRequest('/sessions')
      .then((res) => {
        if (res.sessions?.length) setLiveSession(res.sessions[0]);
      })
      .catch(() => {});

    if (!getStoredToken()) return;
    apiRequest('/student/resources')
      .then((res) => {
        if (Array.isArray(res.resources)) {
          setResources(res.resources);
        }
      })
      .catch(() => {});
  }, [currentUser?.id, JSON.stringify(accessOptions)]);

  const handleLaunchResource = (res) => {
    if (res.accessUrl.startsWith('/vault')) {
      setActiveTab?.('documents');
      return;
    }
    if (res.accessUrl.startsWith('/exams')) {
      setActiveTab?.('exams');
      return;
    }
    setStatusMessage(`Provisioned endpoint ready for ${res.title}: ${res.accessUrl}`);
    setTimeout(() => setStatusMessage(''), 5000);
  };

  const activeUser = currentUser || CURRENT_STUDENT;

  return (
    <div className="space-y-6">
      {statusMessage && (
        <div className="p-3.5 rounded-xl bg-cyan-950/80 border border-cyan-700 text-cyan-200 text-xs font-mono flex items-center justify-between">
          <span>{statusMessage}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-950/80 border border-cyan-800 text-cyan-400 text-xs font-mono mb-2">
            <FolderLock className="w-3.5 h-3.5" />
            <span>Dedicated Resource Allocation</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            My Assigned Resources &amp; Lab Sandboxes
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm max-w-2xl mt-1">
            All private computing sandboxes, hardware emulators, course documents, and exam vouchers allocated to your ID (<strong>{activeUser.id}</strong>).
          </p>
        </div>

        <button
          onClick={onOpenInviteModal}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs flex items-center gap-2 cursor-pointer shadow-lg shadow-cyan-950"
        >
          <Sparkles className="w-4 h-4" />
          <span>Redeem New Invite Link</span>
        </button>
      </div>

      <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between text-xs font-mono text-slate-400">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-cyan-400" />
          <span>Governance Policy: <strong>Admin Defined Role &amp; Permission Matrix Active</strong></span>
        </div>
        <span className="text-slate-500 text-[11px]">Synced live with server access rules</span>
      </div>

      <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-emerald-950/40 border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-wider">
              Assigned Live Class Session • {liveSession.platformName}
            </span>
          </div>
          <h2 className="text-base font-bold text-white">{liveSession.title}</h2>
          <p className="text-xs text-slate-300">
            Instructor: <strong>{liveSession.instructor}</strong> • Passcode: <span className="font-mono text-cyan-400">{liveSession.passcode}</span>
          </p>
        </div>

        <a
          href={liveSession.meetingUrl}
          target="_blank"
          rel="noreferrer"
          className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-lg shadow-emerald-950"
        >
          <Video className="w-4 h-4" />
          <span>Join Free Class ({String(liveSession.platformName || 'Meeting').split(' ')[0]})</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {resources.map((res) => {
          const allowed = res.allowed !== false;

          return (
            <div
              key={res.id}
              className={`p-5 rounded-2xl border transition-all space-y-4 group ${
                allowed ? 'bg-slate-900 border-slate-800 hover:border-cyan-500/40' : 'bg-slate-950/90 border-rose-900/40 opacity-80'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                    allowed ? 'bg-cyan-950 text-cyan-400 border border-cyan-800' : 'bg-rose-950 text-rose-400 border border-rose-800'
                  }`}
                >
                  {allowed ? res.badge : 'Access Restricted'}
                </span>

                <span className={`text-[11px] font-mono flex items-center gap-1 ${allowed ? 'text-emerald-400' : 'text-rose-400 font-bold'}`}>
                  {allowed ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {res.status}
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      Locked by Admin Options
                    </>
                  )}
                </span>
              </div>

              <div>
                <h3 className={`text-sm sm:text-base font-bold transition-colors ${allowed ? 'text-white group-hover:text-cyan-300' : 'text-slate-400'}`}>
                  {res.title}
                </h3>
                <p className="text-xs text-slate-400 mt-1 font-mono">
                  Type: {res.type} • Validity: {res.expiry}
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80 font-mono text-[11px] text-slate-400 flex items-center justify-between">
                <span className="truncate pr-2">
                  {allowed ? `Endpoint: ${res.accessUrl}` : 'Endpoint: [LOCKED PENDING ADMIN APPROVAL]'}
                </span>
                {allowed ? <Key className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" /> : <Lock className="w-3.5 h-3.5 text-rose-400 flex-shrink-0" />}
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-slate-800/80 text-xs">
                <span className="text-slate-500 font-mono text-[11px]">Authorized for: {activeUser.id}</span>

                {allowed ? (
                  <button
                    onClick={() => handleLaunchResource(res)}
                    className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Launch Resource</span>
                    <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
                  </button>
                ) : (
                  <button
                    disabled
                    className="px-3.5 py-1.5 rounded-lg bg-rose-950/60 border border-rose-800/60 text-rose-300 font-semibold flex items-center gap-1.5 cursor-not-allowed text-[11px]"
                  >
                    <Lock className="w-3 h-3" />
                    <span>Locked by Admin Option</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
