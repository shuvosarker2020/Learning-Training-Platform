import React, { useState, useEffect } from 'react';
import { Megaphone, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { apiRequest } from '../lib/api';

export default function SiteBannerBar({ refreshKey = 0 }) {
  const [banners, setBanners] = useState([]);
  const [dismissedIds, setDismissedIds] = useState([]);

  useEffect(() => {
    apiRequest('/notices')
      .then((res) => {
        if (Array.isArray(res.banners)) {
          setBanners(res.banners);
        }
      })
      .catch(() => {});
  }, [refreshKey]);

  const activeBanners = banners.filter((b) => !dismissedIds.includes(b.id));
  if (activeBanners.length === 0) return null;

  return (
    <div className="space-y-1">
      {activeBanners.map((b) => {
        const isUrgent = b.severity === 'urgent';
        const isWarn = b.severity === 'warning';
        const isSuccess = b.severity === 'success';
        const Icon = isUrgent || isWarn ? AlertTriangle : isSuccess ? CheckCircle2 : Megaphone;

        const barStyle = isUrgent
          ? 'bg-rose-950/90 border-rose-700 text-rose-200'
          : isWarn
          ? 'bg-amber-950/90 border-amber-700 text-amber-200'
          : isSuccess
          ? 'bg-emerald-950/90 border-emerald-700 text-emerald-200'
          : 'bg-cyan-950/90 border-cyan-700 text-cyan-200';

        return (
          <div key={b.id} className={`w-full border-b px-4 sm:px-6 py-2.5 text-xs ${barStyle}`}>
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 flex-shrink-0" />
                <div className="truncate sm:whitespace-normal">
                  <strong className="font-bold mr-2">[{b.title}]</strong>
                  <span>{b.message}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDismissedIds((prev) => [...prev, b.id])}
                className="p-1 rounded-lg hover:bg-black/15 cursor-pointer flex-shrink-0"
                title="Dismiss banner"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
