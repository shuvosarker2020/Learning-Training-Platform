import React, { useState } from 'react';
import {
  Sparkles,
  BookOpen,
  Radio,
  ShieldCheck,
  Palette,
  Sun,
  Moon,
  UploadCloud,
} from 'lucide-react';
import AuthFormPanel from './AuthFormPanel';
import SiteBannerBar from './SiteBannerBar';

export default function LandingAuthGate({
  onAuthSuccess,
  theme,
  setTheme,
  initialMode = 'signin',
}) {
  const [selectedMode, setSelectedMode] = useState(initialMode);

  const themeChoices = [
    { id: 'white', label: 'White', icon: Sun },
    { id: 'royal', label: 'Royal Blue', icon: ShieldCheck },
    { id: 'emerald', label: 'Teal', icon: Sparkles },
    { id: 'navy', label: 'Dark Pro', icon: Moon },
  ];

  return (
    <div className="min-h-screen ngntc-app-shell flex flex-col justify-between transition-colors duration-300">
      <header className="w-full border-b border-slate-800 bg-slate-950/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/ngntc-symbol.svg"
              alt="NGNTC Logo"
              className="w-10 h-10 object-contain drop-shadow"
            />
            <div>
              <div className="font-extrabold text-sm sm:text-base tracking-tight text-white">
                NEXT GENERATION <span className="text-cyan-400">NETWORK</span>
              </div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Training Centre • ULTRA AI Academy
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Palette className="w-4 h-4 text-cyan-400 hidden sm:block mr-1" />
            {themeChoices.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTheme(t.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 border cursor-pointer transition-colors ${
                    theme === t.id
                      ? 'bg-cyan-500 text-slate-950 border-cyan-500 font-bold'
                      : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span className="hidden sm:inline">{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <SiteBannerBar />

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-8 sm:py-12">
        <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2.5 p-2 pr-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-sm">
              <img src="/ngntc-symbol.svg" alt="NGNTC" className="w-11 h-11 rounded-xl" />
              <div>
                <span className="text-[11px] font-mono uppercase tracking-widest text-cyan-400 font-bold block">
                  Official Learning Portal
                </span>
                <span className="text-xs font-semibold text-slate-300">
                  AI • Networking • Software • Cloud • Security
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight text-white leading-tight">
                To Learn with NGNTC using ULTRA AI platform
              </h1>
              <p className="text-sm sm:text-base text-slate-400 leading-relaxed max-w-xl">
                Sign up with your Gmail or create a manual username and password to explore ongoing and upcoming courses, join trainer-approved live sessions, and read interactive study books.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1.5">
                <BookOpen className="w-5 h-5 text-cyan-400" />
                <h3 className="text-xs font-bold text-white">Book, Word &amp; Flash</h3>
                <p className="text-[11px] text-slate-400">
                  Read uploaded course books in book, Word, and flashcard views.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1.5">
                <Radio className="w-5 h-5 text-purple-400" />
                <h3 className="text-xs font-bold text-white">Live Interactive Class</h3>
                <p className="text-[11px] text-slate-400">
                  Trainer approval, multi-color whiteboard, recording, WhatsApp &amp; SMS share.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1.5">
                <Sparkles className="w-5 h-5 text-emerald-400" />
                <h3 className="text-xs font-bold text-white">ULTRA AI Support</h3>
                <p className="text-[11px] text-slate-400">
                  Instant course answers with Email, Telegram &amp; WhatsApp escalation.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900 border border-purple-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <h3 className="text-xs font-bold text-white">Join Our Faculty as a Trainer</h3>
                <p className="text-[11px] text-slate-400">
                  If you want to apply as a trainer, please upload your resume / CV.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMode('apply-trainer')}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer flex-shrink-0"
              >
                <UploadCloud className="w-4 h-4" />
                <span>Upload CV &amp; Apply</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-8 shadow-xl">
              <AuthFormPanel
                isOpen={true}
                initialMode={selectedMode}
                onAuthSuccess={onAuthSuccess}
              />
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-800 bg-slate-950/90 py-4 px-6 text-center text-xs font-mono text-slate-500">
        Next Generation Network Training Centre (NGNTC) • To Learn with NGNTC using ULTRA AI platform
      </footer>
    </div>
  );
}
