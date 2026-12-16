import React, { useState, useEffect } from 'react';
import { BellRing, Megaphone, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { apiRequest } from '../lib/api';

export default function NoticeBoardPanel({ refreshKey = 0, title = 'Official Notice Board' }) {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest('/notices')
      .then((res) => {
        if (Array.isArray(res.notices)) {
          setNotices(res.notices);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [refreshKey]);

  return (
    <div className="p-5 sm:p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-white flex items-center gap-2">
          <BellRing className="w-4 h-4 text-cyan-400" />
          <span>{title}</span>
        </h3>
        <span className="px-2.5 py-0.5 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-800 text-[10px] font-mono font-bold">
          {notices.length} Active Notice{notices.length === 1 ? '' : 's'}
        </span>
      </div>

      {loading ? (
        <p className="text-xs font-mono text-slate-400">Loading official notices...</p>
      ) : notices.length === 0 ? (
        <p className="text-xs text-slate-400">No active notices posted right now.</p>
      ) : (
        <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
          {notices.map((n) => {
            const isWarn = n.severity === 'warning' || n.severity === 'urgent';
            const isSuccess = n.severity === 'success';
            const Icon = isWarn ? AlertTriangle : isSuccess ? CheckCircle2 : Megaphone;

            return (
              <div
                key={n.id}
                className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-white">
                    <Icon
                      className={`w-3.5 h-3.5 flex-shrink-0 ${
                        isWarn ? 'text-amber-400' : isSuccess ? 'text-emerald-400' : 'text-cyan-400'
                      }`}
                    />
                    <span>{n.title}</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-[10px]">
                    {n.showAsBanner && (
                      <span className="px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800">
                        Banner
                      </span>
                    )}
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 uppercase">
                      {n.audience}
                    </span>
                  </div>
                </div>

                <p className="text-slate-300 leading-relaxed">{n.message}</p>

                <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 pt-1">
                  <span>Posted by {n.createdBy || 'Administration'}</span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {String(n.createdAt || '').slice(0, 10) || 'Today'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
