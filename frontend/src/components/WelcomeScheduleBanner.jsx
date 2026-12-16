import React, { useState, useEffect } from 'react';
import { Sun, Sunset, Moon, CalendarClock, HeartHandshake } from 'lucide-react';

function getTimeScheduleMeta(date) {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) {
    return {
      greeting: 'Good Morning',
      scheduleLabel: 'Morning Academic & Lab Session',
      Icon: Sun,
      accent: 'text-amber-400',
    };
  }
  if (hour >= 12 && hour < 17) {
    return {
      greeting: 'Good Afternoon',
      scheduleLabel: 'Afternoon Engineering Practice Window',
      Icon: Sun,
      accent: 'text-cyan-400',
    };
  }
  if (hour >= 17 && hour < 21) {
    return {
      greeting: 'Good Evening',
      scheduleLabel: 'Evening Live Class & Mentorship Window',
      Icon: Sunset,
      accent: 'text-purple-400',
    };
  }
  return {
    greeting: 'Good Night',
    scheduleLabel: '24/7 Self-Paced Lab & Reading Window',
    Icon: Moon,
    accent: 'text-cyan-400',
  };
}

export function computeDaysStayed(user) {
  const rawDate = user?.createdAt || user?.profileMeta?.enrolledDate || user?.enrolledDate;
  if (!rawDate) return { days: 1, sinceDate: new Date().toISOString().slice(0, 10) };

  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) {
    return { days: 1, sinceDate: String(rawDate).slice(0, 10) };
  }
  const diffMs = Math.max(0, Date.now() - parsed.getTime());
  const days = Math.max(1, Math.floor(diffMs / 86400000) + 1);
  return { days, sinceDate: parsed.toISOString().slice(0, 10) };
}

export default function WelcomeScheduleBanner({ currentUser }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  if (!currentUser) return null;

  const { greeting, scheduleLabel, Icon, accent } = getTimeScheduleMeta(now);
  const { days, sinceDate } = computeDaysStayed(currentUser);
  const timeFormatted = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateFormatted = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div className="mb-6 p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
      <div className="flex items-start sm:items-center gap-3.5">
        <div className="p-2.5 rounded-xl bg-cyan-950 border border-cyan-800 flex-shrink-0">
          <Icon className={`w-5 h-5 ${accent}`} />
        </div>
        <div>
          <h2 className="text-sm sm:text-base font-extrabold text-white">
            {greeting}, <span className="text-cyan-400">{currentUser.name}</span>! Welcome to NGNTC ULTRA AI Platform
          </h2>
          <p className="text-xs text-slate-400 mt-0.5 font-mono">
            @{currentUser.username || 'member'} • {scheduleLabel} • {dateFormatted} ({timeFormatted})
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
        <div className="px-3 py-1.5 rounded-xl bg-emerald-950 text-emerald-400 border border-emerald-800 flex items-center gap-1.5 font-bold">
          <HeartHandshake className="w-3.5 h-3.5" />
          <span>With Us: {days} {days === 1 ? 'Day' : 'Days'} (Since {sinceDate})</span>
        </div>
        <div className="px-3 py-1.5 rounded-xl bg-slate-950 text-slate-300 border border-slate-800 flex items-center gap-1.5">
          <CalendarClock className="w-3.5 h-3.5 text-cyan-400" />
          <span className="uppercase">{currentUser.role}</span>
        </div>
      </div>
    </div>
  );
}
