import React, { useState, useRef, useEffect } from 'react';
import {
  MessageCircle,
  X,
  Send,
  Sparkles,
  Mail,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Bot,
} from 'lucide-react';
import { apiRequest } from '../lib/api';

const QUICK_PROMPTS = [
  'What ongoing & upcoming courses are available?',
  'Tell me about AI-301 syllabus & fee',
  'How do live classes & recordings work?',
  'Can I request a custom corporate discount?',
];

export default function SupportChatWidget({ currentUser }) {
  const [isOpen, setIsOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'welcome-ai',
      sender: 'bot',
      text: 'Welcome to NGNTC ULTRA AI Course Assistant! Ask me anything about ongoing or upcoming courses, fees, syllabus, live classes, or study books. If I cannot answer from the system, I automatically escalate to our concern person via Email, Telegram, and WhatsApp.',
      escalated: false,
    },
  ]);

  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  const askAssistant = async (promptText, forceEscalate = false) => {
    const cleanText = String(promptText || question).trim();
    if (!cleanText || sending) return;

    const userMsgId = `u-${Date.now()}`;
    setMessages((prev) => [...prev, { id: userMsgId, sender: 'user', text: cleanText }]);
    if (!promptText) setQuestion('');
    setSending(true);

    try {
      const data = await apiRequest('/support/chat', {
        method: 'POST',
        body: JSON.stringify({
          question: cleanText,
          userName: currentUser?.name || 'Website Visitor',
          userEmail: currentUser?.email || guestEmail || '',
          forceEscalate,
        }),
      });

      setMessages((prev) => [
        ...prev,
        {
          id: data.queryId || `bot-${Date.now()}`,
          sender: 'bot',
          text: data.reply,
          queryId: data.queryId,
          originalQuestion: cleanText,
          answered: data.answered,
          escalated: data.escalated,
          escalation: data.escalation,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'bot',
          text: err.message || 'Unable to reach ULTRA AI service right now.',
          escalated: false,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleManualEscalate = async (msg) => {
    if (sending || msg.escalated) return;
    setSending(true);
    try {
      const data = await apiRequest('/support/escalate', {
        method: 'POST',
        body: JSON.stringify({
          queryId: msg.queryId,
          question: msg.originalQuestion || msg.text,
          userName: currentUser?.name || 'Website Visitor',
          userEmail: currentUser?.email || guestEmail || '',
        }),
      });

      setMessages((prev) =>
        prev.map((m) =>
          m.id === msg.id ? { ...m, escalated: true, escalation: data.escalation } : m
        )
      );
    } catch {
      // ignore error toast inline
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-bold text-xs sm:text-sm shadow-xl hover:scale-[1.02] transition-transform cursor-pointer"
        >
          <MessageCircle className="w-5 h-5" />
          <span>ULTRA AI Course Chat</span>
        </button>
      ) : (
        <div className="w-[360px] sm:w-[410px] h-[540px] max-h-[82vh] rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl flex flex-col overflow-hidden">
          <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-cyan-950 text-cyan-400 border border-cyan-800">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                  <span>NGNTC ULTRA AI Chat</span>
                  <Sparkles className="w-3 h-3 text-cyan-400" />
                </h3>
                <span className="text-[10px] font-mono text-emerald-400">
                  System Knowledge + Email/Telegram/WhatsApp Escalation
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 p-4 overflow-y-auto space-y-3 text-xs">
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => askAssistant(q)}
                  className="px-2.5 py-1 rounded-full bg-slate-950 border border-slate-800 hover:border-cyan-500 text-[10px] font-mono text-cyan-400 cursor-pointer transition-colors text-left"
                >
                  {q}
                </button>
              ))}
            </div>

            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl p-3 whitespace-pre-line leading-relaxed ${
                    m.sender === 'user'
                      ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-medium'
                      : 'bg-slate-950 border border-slate-800 text-slate-200'
                  }`}
                >
                  {m.text}
                </div>

                {m.sender === 'bot' && m.queryId && !m.escalated && (
                  <button
                    type="button"
                    onClick={() => handleManualEscalate(m)}
                    className="mt-1.5 text-[10px] font-mono text-amber-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <AlertTriangle className="w-3 h-3" />
                    <span>Not satisfied? Escalate to Concern Person (Email/Telegram/WhatsApp)</span>
                  </button>
                )}

                {m.escalated && m.escalation && (
                  <div className="mt-2 w-full rounded-xl bg-amber-950/60 border border-amber-800/70 p-3 space-y-2 text-[11px] font-mono">
                    <div className="flex items-center justify-between text-amber-400 font-bold">
                      <span className="flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Escalated to {m.escalation.concernPerson}
                      </span>
                      <span>#{m.queryId}</span>
                    </div>
                    <div className="space-y-1 text-[10px] text-slate-300">
                      <div className="flex items-center gap-1.5">
                        <Mail className="w-3 h-3 text-cyan-400" />
                        <span>Email ({m.escalation.concernEmail}): {m.escalation.channels?.email?.status}</span>
                      </div>
                      <div>Telegram ({m.escalation.concernTelegram}): {m.escalation.channels?.telegram?.status}</div>
                      <div>WhatsApp ({m.escalation.concernWhatsapp}): {m.escalation.channels?.whatsapp?.status}</div>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {m.escalation.channels?.telegram?.shareUrl && (
                        <a
                          href={m.escalation.channels.telegram.shareUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-sky-600 text-white font-bold text-[10px] inline-flex items-center gap-1"
                        >
                          <span>Telegram</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {m.escalation.channels?.whatsapp?.shareUrl && (
                        <a
                          href={m.escalation.channels.whatsapp.shareUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[10px] inline-flex items-center gap-1"
                        >
                          <span>WhatsApp</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              askAssistant();
            }}
            className="p-3 bg-slate-950 border-t border-slate-800 space-y-2"
          >
            {!currentUser?.email && (
              <input
                type="email"
                placeholder="Your email (optional, for escalation follow-up)"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                className="w-full px-3 py-1.5 text-[11px] bg-slate-900 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-cyan-500"
              />
            )}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask any course question..."
                className="flex-1 px-3 py-2 text-xs bg-slate-900 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
              />
              <button
                type="submit"
                disabled={sending || !question.trim()}
                className="p-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 cursor-pointer"
                aria-label="Send query"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
