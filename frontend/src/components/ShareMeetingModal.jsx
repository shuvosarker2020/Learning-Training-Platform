import React, { useState } from 'react';
import {
  X,
  Share2,
  MessageSquare,
  Smartphone,
  ExternalLink,
  Copy,
  CheckCircle2,
  Send,
} from 'lucide-react';
import { apiRequest } from '../lib/api';

export default function ShareMeetingModal({ isOpen, onClose, session }) {
  const [whatsappPhones, setWhatsappPhones] = useState('+8801700000000');
  const [smsPhones, setSmsPhones] = useState('+8801700000000');
  const [customMessage, setCustomMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [shareResult, setShareResult] = useState(null);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen || !session) return null;

  const meetingUrl = session.meetingUrl || window.location.origin;

  const handleDispatchShare = async (e) => {
    e.preventDefault();
    setSending(true);
    setErrorMsg('');
    try {
      const data = await apiRequest('/sessions/share', {
        method: 'POST',
        body: JSON.stringify({
          sessionId: session.id || session.sessionId,
          title: session.title,
          meetingUrl,
          passcode: session.passcode,
          whatsappPhones,
          smsPhones,
          customMessage,
        }),
      });
      setShareResult(data);
    } catch (err) {
      setErrorMsg(err.message || 'Unable to generate WhatsApp/SMS share links.');
    } finally {
      setSending(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard?.writeText(
      `Join "${session.title}"\nURL: ${meetingUrl}\nPasscode: ${session.passcode || 'NGNTC-2026'}`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-800 p-6 shadow-2xl space-y-4 my-8">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 text-xs font-mono mb-2">
            <Share2 className="w-3.5 h-3.5" />
            <span>Share Class Link (WhatsApp &amp; SMS)</span>
          </div>
          <h3 className="text-lg font-bold text-white">{session.title}</h3>
          <p className="text-xs text-slate-400 font-mono truncate mt-0.5">{meetingUrl}</p>
        </div>

        {errorMsg && (
          <div className="p-2.5 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs font-mono">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleDispatchShare} className="space-y-3 text-xs">
          <div>
            <label className="block text-slate-400 font-mono mb-1 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
              WhatsApp Numbers (comma-separated, students &amp; concerns)
            </label>
            <input
              type="text"
              value={whatsappPhones}
              onChange={(e) => setWhatsappPhones(e.target.value)}
              placeholder="+88017..., +88018..."
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 font-mono"
            />
          </div>

          <div>
            <label className="block text-slate-400 font-mono mb-1 flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-cyan-400" />
              SMS Mobile Numbers (comma-separated)
            </label>
            <input
              type="text"
              value={smsPhones}
              onChange={(e) => setSmsPhones(e.target.value)}
              placeholder="+88017..., +88018..."
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 font-mono"
            />
          </div>

          <div>
            <label className="block text-slate-400 font-mono mb-1">Custom Invitation Note (optional)</label>
            <textarea
              rows={2}
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              placeholder="Optional note for students and concern persons..."
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={sending}
              className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{sending ? 'Preparing Dispatch...' : 'Share via WhatsApp & SMS'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-cyan-400" />
              <span>{copied ? 'Copied!' : 'Copy Invite'}</span>
            </button>
          </div>
        </form>

        {shareResult && (
          <div className="p-4 rounded-xl bg-slate-950 border border-emerald-800/60 space-y-3 text-xs">
            <div className="flex items-center gap-1.5 text-emerald-400 font-bold font-mono">
              <CheckCircle2 className="w-4 h-4" />
              <span>Ready &amp; Logged in System Audit Trail</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {shareResult.whatsapp?.map((w, idx) => (
                <a
                  key={`wa-${idx}`}
                  href={w.shareUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] inline-flex items-center gap-1.5"
                >
                  <span>Open WhatsApp ({w.target})</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ))}
              {shareResult.sms?.map((s, idx) => (
                <a
                  key={`sms-${idx}`}
                  href={s.shareUrl}
                  className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-[11px] inline-flex items-center gap-1.5"
                >
                  <span>Launch SMS ({s.target})</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
