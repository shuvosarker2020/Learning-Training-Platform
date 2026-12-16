import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  Mic,
  MicOff,
  Video as VideoIcon,
  VideoOff,
  Hand,
  MessageSquare,
  Users,
  ExternalLink,
  Terminal,
  Maximize2,
  ShieldCheck,
  Code2,
  PenTool,
  MonitorUp,
  CircleDot,
  Square,
  Share2,
  Plus,
  Check,
  X,
  Lock,
  Clock,
  FileText,
  Download,
  VolumeX,
} from 'lucide-react';
import WatermarkOverlay from '../components/WatermarkOverlay';
import WhiteboardCanvas from '../components/WhiteboardCanvas';
import ShareMeetingModal from '../components/ShareMeetingModal';
import { CURRENT_STUDENT, UPCOMING_TRAININGS, MEETING_PROVIDERS } from '../data/mockData';
import { apiRequest, apiUpload, getStoredToken } from '../lib/api';

export default function LiveClass({ currentUser }) {
  const activeUser = currentUser || CURRENT_STUDENT;
  const isHostUser = activeUser.role === 'trainer' || activeUser.role === 'admin';

  const [sessions, setSessions] = useState(UPCOMING_TRAININGS);
  const [selectedSession, setSelectedSession] = useState(UPCOMING_TRAININGS[0]);
  const [stageMode, setStageMode] = useState('video'); // video | whiteboard | shared | recordings
  const [activeTab, setActiveTab] = useState('chat'); // chat | share | participants | code

  // Classroom permissions & live controls state
  const [accessState, setAccessState] = useState({
    accessStatus: isHostUser ? 'Allowed' : 'Not Requested',
    muteAll: false,
    micMuted: true,
    handRaised: false,
    recordingActive: false,
    sharedInfo: [],
    recordings: [],
    participants: [],
  });
  const [requestingAccess, setRequestingAccess] = useState(false);

  // Local media / recording
  const [videoOff, setVideoOff] = useState(true);
  const [screenStream, setScreenStream] = useState(null);
  const [isRecordingLocal, setIsRecordingLocal] = useState(false);
  const [localRecordings, setLocalRecordings] = useState([]);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const screenVideoRef = useRef(null);
  const playerContainerRef = useRef(null);

  // Messaging, sharing & modals
  const [chatInput, setChatInput] = useState('');
  const [shareNoteInput, setShareNoteInput] = useState('');
  const [shareLinkInput, setShareLinkInput] = useState('');
  const [compileOutput, setCompileOutput] = useState('');
  const [statusBanner, setStatusBanner] = useState('');
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isCreateMeetingOpen, setIsCreateMeetingOpen] = useState(false);
  const [creatingMeeting, setCreatingMeeting] = useState(false);
  const [newMeetingForm, setNewMeetingForm] = useState({
    title: '',
    provider: 'jitsi',
    passcode: 'NGNTC-2026',
    customUrl: `https://meet.jit.si/NGNTC-Live-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
  });

  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'Dr. Elena Rostova',
      role: 'Instructor',
      time: '20:02',
      text: 'Welcome! Request admission above if joining as a student, or explore the whiteboard and shared resources once admitted.',
    },
  ]);

  const showStatus = (msg) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner(''), 4000);
  };

  const loadSessions = async (selectId) => {
    try {
      const res = await apiRequest('/sessions');
      if (Array.isArray(res.sessions) && res.sessions.length > 0) {
        setSessions(res.sessions);
        if (selectId) {
          const found = res.sessions.find((s) => s.id === selectId);
          if (found) setSelectedSession(found);
        } else {
          setSelectedSession((prev) => res.sessions.find((s) => s.id === prev?.id) || res.sessions[0]);
        }
      }
    } catch {
      // keep fallback
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessionState = async () => {
    if (!getStoredToken() || !selectedSession?.id) return;
    try {
      const state = await apiRequest(`/sessions/${selectedSession.id}/state`);
      setAccessState((prev) => ({
        ...prev,
        ...state,
      }));
    } catch {
      // ignore if mock fallback
    }
  };

  const loadChat = async () => {
    if (!getStoredToken() || !selectedSession?.id) return;
    try {
      const res = await apiRequest(`/sessions/${selectedSession.id}/chat`);
      if (Array.isArray(res.messages) && res.messages.length > 0) {
        setMessages(res.messages);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadSessionState();
    loadChat();
    const timer = setInterval(() => {
      loadSessionState();
      loadChat();
    }, 3500);
    return () => clearInterval(timer);
  }, [selectedSession?.id, activeUser.id]);

  useEffect(() => {
    if (screenVideoRef.current && screenStream) {
      screenVideoRef.current.srcObject = screenStream;
    }
  }, [screenStream, stageMode]);

  useEffect(() => {
    if (!isRecordingLocal && !accessState.recordingActive) {
      setRecordingSeconds(0);
      return;
    }
    const t = setInterval(() => setRecordingSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [isRecordingLocal, accessState.recordingActive]);

  const isAdmitted = isHostUser || accessState.accessStatus === 'Allowed';

  const handleRequestJoin = async () => {
    setRequestingAccess(true);
    try {
      const res = await apiRequest(`/sessions/${selectedSession.id}/request-join`, { method: 'POST' });
      setAccessState((prev) => ({ ...prev, accessStatus: res.status || 'Pending' }));
      showStatus(res.message || 'Join request sent to trainer.');
    } catch (err) {
      showStatus(err.message || 'Unable to send join request.');
    } finally {
      setRequestingAccess(false);
    }
  };

  const handleParticipantDecision = async (userId, payload) => {
    try {
      await apiRequest(`/sessions/${selectedSession.id}/participants/${userId}/decision`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      await loadSessionState();
      showStatus('Participant status updated.');
    } catch (err) {
      showStatus(err.message);
    }
  };

  const handleToggleMuteAll = async () => {
    const nextMuteAll = !accessState.muteAll;
    try {
      const res = await apiRequest(`/sessions/${selectedSession.id}/mute-all`, {
        method: 'POST',
        body: JSON.stringify({ muteAll: nextMuteAll }),
      });
      setAccessState((prev) => ({ ...prev, muteAll: res.muteAll }));
      await loadSessionState();
      showStatus(res.message);
    } catch (err) {
      showStatus(err.message);
    }
  };

  const handleToggleSelfMic = async () => {
    if (!isHostUser && accessState.muteAll) {
      showStatus('All microphones are muted by the Trainer.');
      return;
    }
    const nextMuted = !accessState.micMuted;
    setAccessState((prev) => ({ ...prev, micMuted: nextMuted }));
    try {
      await apiRequest(`/sessions/${selectedSession.id}/hand`, {
        method: 'POST',
        body: JSON.stringify({ micMuted: nextMuted }),
      });
    } catch {
      // ignore
    }
  };

  const handleToggleRaiseHand = async () => {
    const nextHand = !accessState.handRaised;
    setAccessState((prev) => ({ ...prev, handRaised: nextHand }));
    try {
      await apiRequest(`/sessions/${selectedSession.id}/hand`, {
        method: 'POST',
        body: JSON.stringify({ handRaised: nextHand }),
      });
    } catch {
      // ignore
    }
  };

  const handleToggleScreenShare = async () => {
    if (screenStream) {
      screenStream.getTracks().forEach((t) => t.stop());
      setScreenStream(null);
      showStatus('Screen sharing stopped.');
      return;
    }
    try {
      if (!navigator.mediaDevices?.getDisplayMedia) {
        showStatus('Screen capture API is not available in this browser context.');
        return;
      }
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        setScreenStream(null);
      });
      setScreenStream(stream);
      setStageMode('video');
      showStatus('Live screen sharing active inside stage.');
    } catch {
      showStatus('Screen share permission was cancelled.');
    }
  };

  const handleToggleRecording = async () => {
    const stopping = accessState.recordingActive || isRecordingLocal;
    if (!stopping) {
      try {
        // Attempt local capture from active screen share or whiteboard canvas if available
        let captureStream = screenStream;
        if (!captureStream) {
          const canvasEl = document.querySelector('canvas');
          if (canvasEl && canvasEl.captureStream) {
            captureStream = canvasEl.captureStream(15);
          }
        }
        if (captureStream && typeof MediaRecorder !== 'undefined') {
          recordedChunksRef.current = [];
          const recorder = new MediaRecorder(captureStream);
          recorder.ondataavailable = (e) => {
            if (e.data && e.data.size > 0) recordedChunksRef.current.push(e.data);
          };
          recorder.onstop = () => {
            if (recordedChunksRef.current.length > 0) {
              const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
              const blobUrl = URL.createObjectURL(blob);
              setLocalRecordings((prev) => [
                {
                  id: `LOC-REC-${Date.now()}`,
                  title: `${selectedSession.title} (Local Capture)`,
                  url: blobUrl,
                  createdAt: new Date().toLocaleTimeString(),
                  sizeKb: (blob.size / 1024).toFixed(1),
                },
                ...prev,
              ]);
            }
          };
          recorder.start(1000);
          mediaRecorderRef.current = recorder;
        }
        setIsRecordingLocal(true);
        if (isHostUser) {
          await apiRequest(`/sessions/${selectedSession.id}/recording`, {
            method: 'POST',
            body: JSON.stringify({ action: 'start' }),
          });
        }
        await loadSessionState();
        showStatus('Live session recording started.');
      } catch (err) {
        showStatus(err.message || 'Recording started locally.');
      }
      return;
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecordingLocal(false);
    if (isHostUser) {
      try {
        await apiRequest(`/sessions/${selectedSession.id}/recording`, {
          method: 'POST',
          body: JSON.stringify({ action: 'stop', durationSeconds: recordingSeconds }),
        });
      } catch {
        // ignore
      }
    }
    await loadSessionState();
    setStageMode('recordings');
    showStatus('Recording stopped and saved to Recordings tab.');
  };

  const handleShareInfoSubmit = async (e) => {
    e.preventDefault();
    if (!shareNoteInput.trim()) return;
    try {
      const res = await apiRequest(`/sessions/${selectedSession.id}/shared-info`, {
        method: 'POST',
        body: JSON.stringify({
          message: shareNoteInput.trim(),
          attachmentUrl: shareLinkInput.trim(),
        }),
      });
      setAccessState((prev) => ({ ...prev, sharedInfo: res.sharedInfo || prev.sharedInfo }));
      setShareNoteInput('');
      setShareLinkInput('');
      showStatus('Shared info broadcast to classroom.');
    } catch (err) {
      showStatus(err.message);
    }
  };

  const handleShareWhiteboardBlob = async (blob) => {
    try {
      const formData = new FormData();
      formData.append('file', new File([blob], `whiteboard-${Date.now()}.png`, { type: 'image/png' }));
      formData.append('title', `Whiteboard Snapshot: ${selectedSession.title}`);
      formData.append('course', selectedSession.courseId || 'AI-301');
      formData.append('category', 'Live Whiteboard Snapshot');
      const uploadRes = await apiUpload('/documents/upload', formData);

      await apiRequest(`/sessions/${selectedSession.id}/shared-info`, {
        method: 'POST',
        body: JSON.stringify({
          message: `Shared Whiteboard diagram snapshot (${uploadRes.document?.title || 'PNG'}) saved to Lab Vault.`,
        }),
      });
      await loadSessionState();
      showStatus('Whiteboard snapshot saved to Vault & shared with class!');
    } catch (err) {
      showStatus(err.message || 'Saved PNG locally; sign in to upload to shared vault.');
    }
  };

  const handleCreateQuickMeeting = async (e) => {
    e.preventDefault();
    setCreatingMeeting(true);
    const prov = MEETING_PROVIDERS.find((p) => p.id === newMeetingForm.provider);
    try {
      const data = await apiRequest('/sessions/create-meeting', {
        method: 'POST',
        body: JSON.stringify({
          title: newMeetingForm.title,
          provider: newMeetingForm.provider,
          providerName: prov?.name,
          customUrl: newMeetingForm.customUrl,
          passcode: newMeetingForm.passcode,
          date: 'Today',
          time: 'Live Now',
        }),
      });
      await loadSessions(data.sessionId);
      setIsCreateMeetingOpen(false);
      showStatus('New meeting created! You can now share via WhatsApp/SMS.');
    } catch (err) {
      showStatus(err.message);
    } finally {
      setCreatingMeeting(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const text = chatInput.trim();
    setChatInput('');

    try {
      const res = await apiRequest(`/sessions/${selectedSession.id}/chat`, {
        method: 'POST',
        body: JSON.stringify({ text }),
      });
      if (res.message) setMessages((prev) => [...prev, res.message]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          sender: activeUser.name,
          role: isHostUser ? 'Instructor' : 'Student',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          text,
        },
      ]);
    }
  };

  const handleFullscreen = () => {
    if (!playerContainerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      playerContainerRef.current.requestFullscreen?.().catch(() => {});
    }
  };

  return (
    <div className="space-y-4">
      {statusBanner && (
        <div className="p-3 rounded-xl bg-cyan-950 border border-cyan-500/40 text-cyan-300 text-xs font-mono">
          {statusBanner}
        </div>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-4 rounded-xl bg-slate-900 border border-slate-800">
        <div className="flex items-center gap-3">
          <span className="flex h-3 w-3 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono font-bold text-rose-400 uppercase tracking-wider">
                LIVE INTERACTIVE CLASSROOM
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                {selectedSession.platformName}
              </span>
              {(accessState.recordingActive || isRecordingLocal) && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-950 text-rose-400 border border-rose-800 font-bold animate-pulse">
                  ● REC {Math.floor(recordingSeconds / 60)}:{String(recordingSeconds % 60).padStart(2, '0')}
                </span>
              )}
            </div>
            <h1 className="text-sm sm:text-base font-bold text-white mt-0.5">{selectedSession.title}</h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <select
            value={selectedSession.id}
            onChange={(e) => {
              const found = sessions.find((s) => s.id === e.target.value);
              if (found) setSelectedSession(found);
            }}
            className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title.slice(0, 38)} ({s.date})
              </option>
            ))}
          </select>

          {isHostUser && (
            <button
              type="button"
              onClick={() => setIsCreateMeetingOpen(true)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Meeting</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsShareModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold border border-slate-700 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>WhatsApp / SMS</span>
          </button>

          {isAdmitted && (
            <a
              href={selectedSession.meetingUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Join Room</span>
            </a>
          )}
        </div>
      </div>

      {!isAdmitted ? (
        <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center max-w-2xl mx-auto space-y-5 shadow-lg my-6">
          <div className="inline-flex p-4 rounded-2xl bg-amber-950 text-amber-400 border border-amber-800">
            <Lock className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-extrabold text-white">Trainer Approval Required to Enter Live Class</h2>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Session <strong className="text-white">{selectedSession.title}</strong> led by{' '}
              <strong className="text-cyan-400">{selectedSession.instructor}</strong> requires trainer authorization before entering the live room, whiteboard, and meeting link.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-center gap-4 text-xs font-mono">
            <span>Schedule: <strong>{selectedSession.date} ({selectedSession.time})</strong></span>
            <span>•</span>
            <span>
              Your Status:{' '}
              <strong className={accessState.accessStatus === 'Pending' ? 'text-amber-400' : accessState.accessStatus === 'Denied' ? 'text-rose-400' : 'text-cyan-400'}>
                {accessState.accessStatus}
              </strong>
            </span>
          </div>

          {accessState.accessStatus === 'Pending' ? (
            <div className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-950 text-amber-400 border border-amber-800 text-xs font-mono font-bold">
              <Clock className="w-4 h-4 animate-spin" />
              <span>Waiting for Trainer to Allow Your Entry... (Auto-refreshing)</span>
            </div>
          ) : (
            <button
              type="button"
              disabled={requestingAccess}
              onClick={handleRequestJoin}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-bold text-xs sm:text-sm cursor-pointer shadow-lg"
            >
              {requestingAccess ? 'Sending Request...' : 'Request Trainer Permission to Join Live Class'}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-semibold">
              <div className="flex flex-wrap items-center gap-1">
                {[
                  { id: 'video', label: 'Video & Screen', icon: VideoIcon },
                  { id: 'whiteboard', label: 'Interactive Whiteboard', icon: PenTool },
                  { id: 'shared', label: `Shared Info (${accessState.sharedInfo.length})`, icon: FileText },
                  { id: 'recordings', label: `Recordings (${accessState.recordings.length + localRecordings.length})`, icon: CircleDot },
                ].map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setStageMode(m.id)}
                      className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors ${
                        stageMode === m.id ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400 hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>

              <span className="text-[11px] font-mono text-emerald-400 px-2 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> Admitted
              </span>
            </div>

            {stageMode === 'video' && (
              <div
                ref={playerContainerRef}
                className="relative aspect-video rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 shadow-2xl flex items-center justify-center group"
              >
                <WatermarkOverlay user={activeUser} />

                {screenStream ? (
                  <video
                    ref={screenVideoRef}
                    className="w-full h-full object-contain bg-black"
                    autoPlay
                    playsInline
                    muted
                  />
                ) : (
                  <video
                    className="w-full h-full object-cover"
                    autoPlay
                    loop
                    muted
                    playsInline
                    poster="https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&q=80&w=1200"
                    src="https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4"
                  />
                )}

                <div className="absolute top-4 left-4 z-30 flex items-center gap-2 px-3 py-1 rounded-full bg-rose-600/90 text-white text-xs font-bold font-mono tracking-wider shadow-lg">
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  <span>{screenStream ? 'SCREEN SHARE ACTIVE' : 'LIVE • BROADCAST'}</span>
                </div>

                <div className="absolute bottom-4 right-4 z-30 w-36 h-24 sm:w-44 sm:h-28 rounded-xl overflow-hidden border-2 border-cyan-400 bg-slate-900 shadow-2xl">
                  <img
                    src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=300"
                    alt={selectedSession.instructor}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-0 inset-x-0 bg-slate-950/80 px-2 py-0.5 text-[10px] font-mono text-cyan-300 truncate">
                    {selectedSession.instructor} (Host)
                  </div>
                </div>
              </div>
            )}

            {stageMode === 'whiteboard' && (
              <WhiteboardCanvas onShareBoard={handleShareWhiteboardBlob} canEdit={true} />
            )}

            {stageMode === 'shared' && (
              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 min-h-[360px]">
                <h3 className="text-sm font-mono font-bold text-white uppercase">Shared Classroom Information &amp; Links</h3>
                <form onSubmit={handleShareInfoSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs">
                  <input
                    type="text"
                    placeholder="Share announcement, code note, or resource description..."
                    value={shareNoteInput}
                    onChange={(e) => setShareNoteInput(e.target.value)}
                    required
                    className="sm:col-span-6 px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200"
                  />
                  <input
                    type="url"
                    placeholder="Optional URL (slides, lab, doc)..."
                    value={shareLinkInput}
                    onChange={(e) => setShareLinkInput(e.target.value)}
                    className="sm:col-span-4 px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 font-mono"
                  />
                  <button type="submit" className="sm:col-span-2 py-2 px-3 rounded-xl bg-cyan-500 text-slate-950 font-bold cursor-pointer">
                    Share
                  </button>
                </form>

                <div className="space-y-2.5">
                  {accessState.sharedInfo.length === 0 ? (
                    <p className="text-xs text-slate-400">No items shared in this session yet. Share notes, whiteboard snapshots, or links above.</p>
                  ) : (
                    accessState.sharedInfo.map((item) => (
                      <div key={item.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1">
                        <div className="flex items-center justify-between font-mono text-[10px]">
                          <span className="text-cyan-400 font-bold">{item.author} ({item.role})</span>
                          <span className="text-slate-500">{item.time}</span>
                        </div>
                        <p className="text-slate-200">{item.message}</p>
                        {item.attachmentUrl && (
                          <a href={item.attachmentUrl} target="_blank" rel="noreferrer" className="text-cyan-400 hover:underline font-mono text-[11px] inline-flex items-center gap-1">
                            <ExternalLink className="w-3 h-3" /> {item.attachmentUrl}
                          </a>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {stageMode === 'recordings' && (
              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 min-h-[360px]">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-mono font-bold text-white uppercase">Session Recordings Archive</h3>
                  <button
                    type="button"
                    onClick={handleToggleRecording}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                      accessState.recordingActive || isRecordingLocal
                        ? 'bg-rose-600 text-white'
                        : 'bg-cyan-500 text-slate-950'
                    }`}
                  >
                    {accessState.recordingActive || isRecordingLocal ? <Square className="w-3.5 h-3.5" /> : <CircleDot className="w-3.5 h-3.5" />}
                    <span>{accessState.recordingActive || isRecordingLocal ? 'Stop Recording' : 'Start New Recording'}</span>
                  </button>
                </div>

                <div className="space-y-3 text-xs">
                  {localRecordings.map((rec) => (
                    <div key={rec.id} className="p-3.5 rounded-xl bg-slate-950 border border-emerald-800/50 space-y-2">
                      <div className="flex items-center justify-between">
                        <strong className="text-white">{rec.title}</strong>
                        <span className="text-[10px] font-mono text-emerald-400">{rec.sizeKb} KB • {rec.createdAt}</span>
                      </div>
                      <video src={rec.url} controls className="w-full max-h-48 rounded-lg bg-black" />
                      <a
                        href={rec.url}
                        download={`${rec.id}.webm`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-[11px]"
                      >
                        <Download className="w-3.5 h-3.5" /> Download WebM Video
                      </a>
                    </div>
                  ))}

                  {accessState.recordings.map((rec) => (
                    <div key={rec.id} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                      <div>
                        <strong className="text-white block">{rec.title}</strong>
                        <span className="text-[11px] font-mono text-slate-400">
                          Host: {rec.instructor} • Duration: {rec.durationSeconds}s
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-cyan-950 text-cyan-400 border border-cyan-800">
                        {rec.status}
                      </span>
                    </div>
                  ))}

                  {localRecordings.length === 0 && accessState.recordings.length === 0 && (
                    <p className="text-slate-400">No recordings captured yet. Click "Start Recording" in the control bar to capture the live class or whiteboard.</p>
                  )}
                </div>
              </div>
            )}

            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleSelfMic}
                  className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    accessState.micMuted || (!isHostUser && accessState.muteAll)
                      ? 'bg-rose-950/60 border-rose-800 text-rose-400'
                      : 'bg-emerald-950/60 border-emerald-800 text-emerald-400'
                  }`}
                >
                  {accessState.micMuted || (!isHostUser && accessState.muteAll) ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  <span>{!isHostUser && accessState.muteAll ? 'Host Muted All' : accessState.micMuted ? 'Muted' : 'Mic On'}</span>
                </button>

                {isHostUser && (
                  <button
                    type="button"
                    onClick={handleToggleMuteAll}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                      accessState.muteAll
                        ? 'bg-rose-600 text-white border-rose-500'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                    }`}
                  >
                    <VolumeX className="w-4 h-4" />
                    <span>{accessState.muteAll ? 'Unmute All' : 'Mute All'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setVideoOff(!videoOff)}
                  className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                    videoOff ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-cyan-950 border-cyan-800 text-cyan-400'
                  }`}
                >
                  {videoOff ? <VideoOff className="w-4 h-4" /> : <VideoIcon className="w-4 h-4" />}
                  <span className="hidden sm:inline">{videoOff ? 'Cam Off' : 'Cam On'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleRaiseHand}
                  className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                    accessState.handRaised ? 'bg-amber-500 text-slate-950 font-bold border-amber-400' : 'bg-slate-800 border-slate-700 text-slate-300'
                  }`}
                >
                  <Hand className="w-4 h-4" />
                  <span className="hidden sm:inline">{accessState.handRaised ? 'Hand Raised' : 'Raise Hand'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleScreenShare}
                  className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                    screenStream ? 'bg-emerald-600 text-white border-emerald-500' : 'bg-slate-800 border-slate-700 text-slate-200'
                  }`}
                >
                  <MonitorUp className="w-4 h-4" />
                  <span className="hidden sm:inline">{screenStream ? 'Stop Share' : 'Share Screen'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleRecording}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    accessState.recordingActive || isRecordingLocal
                      ? 'bg-rose-600 text-white border-rose-500 animate-pulse'
                      : 'bg-slate-800 border-slate-700 text-rose-400 hover:bg-slate-700'
                  }`}
                >
                  {accessState.recordingActive || isRecordingLocal ? <Square className="w-4 h-4" /> : <CircleDot className="w-4 h-4" />}
                  <span>{accessState.recordingActive || isRecordingLocal ? 'Stop Rec' : 'Record'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleFullscreen}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs cursor-pointer"
                title="Fullscreen"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="h-[540px] rounded-2xl bg-slate-900 border border-slate-800 flex flex-col overflow-hidden">
            <div className="grid grid-cols-4 border-b border-slate-800 bg-slate-950/80 p-1 gap-1 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setActiveTab('chat')}
                className={`py-2 rounded-lg flex items-center justify-center gap-1 cursor-pointer ${
                  activeTab === 'chat' ? 'bg-slate-800 text-cyan-400 shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Chat</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('participants')}
                className={`py-2 rounded-lg flex items-center justify-center gap-1 cursor-pointer ${
                  activeTab === 'participants' ? 'bg-slate-800 text-cyan-400 shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>{isHostUser ? `Allow (${accessState.participants.filter((p) => p.status === 'Pending').length})` : 'People'}</span>
              </button>
              <button
                type="button"
                onClick={() => setStageMode('whiteboard')}
                className="py-2 rounded-lg flex items-center justify-center gap-1 cursor-pointer text-slate-400 hover:text-white"
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>Board</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('code')}
                className={`py-2 rounded-lg flex items-center justify-center gap-1 cursor-pointer ${
                  activeTab === 'code' ? 'bg-slate-800 text-cyan-400 shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>Code</span>
              </button>
            </div>

            {activeTab === 'chat' && (
              <>
                <div className="flex-1 p-4 overflow-y-auto space-y-3 text-xs">
                  {messages.map((m) => (
                    <div key={m.id} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-slate-200 flex items-center gap-1.5">
                          {m.sender}
                          {String(m.role).includes('Instructor') && (
                            <span className="px-1.5 rounded text-[9px] font-mono bg-cyan-950 text-cyan-400 border border-cyan-800">
                              HOST
                            </span>
                          )}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500">{m.time}</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 text-slate-300 leading-relaxed">
                        {m.text}
                      </div>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSendMessage} className="p-3 border-t border-slate-800 bg-slate-950/60 flex items-center gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask trainer or post message..."
                    className="flex-1 px-3 py-2 text-xs bg-slate-900 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
                  />
                  <button
                    type="submit"
                    className="p-2 rounded-xl bg-cyan-500 text-slate-950 hover:bg-cyan-400 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </>
            )}

            {activeTab === 'participants' && (
              <div className="flex-1 p-4 overflow-y-auto space-y-3 text-xs">
                {isHostUser ? (
                  <>
                    <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                      <span className="font-mono font-bold text-white uppercase text-[11px]">
                        Student Admission Requests
                      </span>
                      <button
                        type="button"
                        onClick={handleToggleMuteAll}
                        className="px-2 py-1 rounded bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                      >
                        {accessState.muteAll ? 'Unmute All' : 'Mute All'}
                      </button>
                    </div>
                    {accessState.participants.length === 0 ? (
                      <p className="text-slate-400">No students waiting in the lobby right now.</p>
                    ) : (
                      accessState.participants.map((p) => (
                        <div key={p.userId} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                          <div className="flex items-center justify-between">
                            <div>
                              <strong className="text-white block">{p.name}</strong>
                              <span className="text-[10px] font-mono text-slate-400">{p.email}</span>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                                p.status === 'Allowed'
                                  ? 'bg-emerald-950 text-emerald-400'
                                  : p.status === 'Denied'
                                  ? 'bg-rose-950 text-rose-400'
                                  : 'bg-amber-950 text-amber-400'
                              }`}
                            >
                              {p.status}
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {p.status !== 'Allowed' && (
                              <button
                                type="button"
                                onClick={() => handleParticipantDecision(p.userId, { decision: 'Allowed' })}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3 h-3" /> Allow
                              </button>
                            )}
                            {p.status !== 'Denied' && (
                              <button
                                type="button"
                                onClick={() => handleParticipantDecision(p.userId, { decision: 'Denied' })}
                                className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                              >
                                <X className="w-3 h-3" /> Deny
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleParticipantDecision(p.userId, { micMuted: !p.micMuted })}
                              className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 font-mono text-[10px] cursor-pointer"
                            >
                              {p.micMuted ? 'Unmute Mic' : 'Mute Mic'}
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </>
                ) : (
                  <div className="space-y-2">
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <span className="text-cyan-400 font-bold block">{selectedSession.instructor}</span>
                      <span className="text-[11px] font-mono text-slate-400">Session Host • Full Controls</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <span className="text-white font-bold block">{activeUser.name} (You)</span>
                      <span className="text-[11px] font-mono text-emerald-400">Admitted by Trainer</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'code' && (
              <div className="flex-1 p-4 bg-slate-950 flex flex-col font-mono text-xs overflow-hidden">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-slate-400 text-[11px]">
                  <span>Shared Sandbox: Rust + Kafka Flow</span>
                  <span className="text-emerald-400">Read-Write Enabled</span>
                </div>
                <textarea
                  defaultValue={`// NGNTC Live Collaborative Sandbox\nfn main() {\n    println!("Connected to NGN-1M Stream");\n}`}
                  className="flex-1 mt-2 bg-transparent text-cyan-300 font-mono text-xs resize-none focus:outline-none leading-relaxed"
                  spellCheck="false"
                />
                {compileOutput && (
                  <div className="p-2 rounded bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-[10px] mb-2">
                    {compileOutput}
                  </div>
                )}
                <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Remote Telemetry Cluster</span>
                  <button
                    type="button"
                    onClick={() => setCompileOutput('Compiled cleanly (0 warnings) • P99 latency: 0.42ms')}
                    className="px-2.5 py-1 rounded bg-cyan-600 text-white font-bold text-[10px] cursor-pointer"
                  >
                    Run Benchmark
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {isCreateMeetingOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
          <div className="relative w-full max-w-md rounded-2xl bg-slate-900 border border-slate-800 p-6 shadow-2xl space-y-4">
            <button
              type="button"
              onClick={() => setIsCreateMeetingOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-white">Create Live Class Meeting</h3>
            <form onSubmit={handleCreateQuickMeeting} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 font-mono mb-1">Meeting Topic</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. AI-301 Live Doubt Clearing & Lab"
                  value={newMeetingForm.title}
                  onChange={(e) => setNewMeetingForm({ ...newMeetingForm, title: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200"
                />
              </div>
              <div>
                <label className="block text-slate-400 font-mono mb-1">Platform</label>
                <select
                  value={newMeetingForm.provider}
                  onChange={(e) => {
                    const p = e.target.value;
                    const rnd = Math.random().toString(36).slice(2, 7).toUpperCase();
                    const url =
                      p === 'jitsi'
                        ? `https://meet.jit.si/NGNTC-${rnd}`
                        : p === 'gmeet'
                        ? `https://meet.google.com/ngn-${rnd.toLowerCase()}`
                        : p === 'teams'
                        ? `https://teams.microsoft.com/l/meetup-join/ngntc-${rnd}`
                        : p === 'zoom'
                        ? `https://zoom.us/j/${Math.floor(1000000000 + Math.random() * 9000000000)}`
                        : `https://webex.com/meet/ngntc-${rnd}`;
                    setNewMeetingForm({ ...newMeetingForm, provider: p, customUrl: url });
                  }}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200"
                >
                  {MEETING_PROVIDERS.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-400 font-mono mb-1">Meeting URL</label>
                <input
                  type="text"
                  required
                  value={newMeetingForm.customUrl}
                  onChange={(e) => setNewMeetingForm({ ...newMeetingForm, customUrl: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-cyan-400 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-400 font-mono mb-1">Passcode</label>
                <input
                  type="text"
                  value={newMeetingForm.passcode}
                  onChange={(e) => setNewMeetingForm({ ...newMeetingForm, passcode: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 font-mono"
                />
              </div>
              <button
                type="submit"
                disabled={creatingMeeting}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-bold cursor-pointer"
              >
                {creatingMeeting ? 'Creating...' : 'Create & Open Meeting Room'}
              </button>
            </form>
          </div>
        </div>
      )}

      <ShareMeetingModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        session={selectedSession}
      />
    </div>
  );
}
