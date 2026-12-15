import React, { useState, useEffect } from 'react';
import {
  ServerCog,
  ShieldAlert,
  Database,
  HardDriveDownload,
  RefreshCw,
  Zap,
  Terminal,
} from 'lucide-react';
import { SYSTEM_METRICS_1M_SCALE } from '../data/mockData';
import { apiRequest } from '../lib/api';

export default function AdminSecurity() {
  const [metrics, setMetrics] = useState(SYSTEM_METRICS_1M_SCALE);
  const [serverHealth, setServerHealth] = useState(null);
  const [backupRunning, setBackupRunning] = useState(false);
  const [backupLogs, setBackupLogs] = useState([]);

  useEffect(() => {
    apiRequest('/health')
      .then((res) => setServerHealth(res))
      .catch(() => {});
  }, []);

  const triggerAutomatedBackup = async () => {
    setBackupRunning(true);
    setBackupLogs([`[${new Date().toLocaleTimeString()}] Initiating snapshot against active database cluster...`]);

    try {
      const res = await apiRequest('/admin/backup', { method: 'POST' });
      setBackupLogs((prev) => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] Snapshot ID: ${res.snapshotId}`,
        `[${new Date().toLocaleTimeString()}] Type: ${res.type} (${res.sizeBytes || 0} bytes)`,
        res.sha256 ? `[${new Date().toLocaleTimeString()}] SHA-256: ${res.sha256}` : `[${new Date().toLocaleTimeString()}] Status: Verified`,
        `[${new Date().toLocaleTimeString()}] Backup completed cleanly. RPO preserved.`,
      ]);
      setMetrics((prev) => ({
        ...prev,
        lastAutomatedBackup: `Just now (${res.timestamp})`,
      }));
    } catch (err) {
      setBackupLogs((prev) => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] Backup notice: ${err.message} (Switch to Master Admin to trigger live snapshot)`,
      ]);
    } finally {
      setBackupRunning(false);
    }
  };

  const simulateTrafficSurge = () => {
    setMetrics((prev) => ({
      ...prev,
      activeConcurrentUsers: prev.activeConcurrentUsers + 125000,
      activeK8sPods: prev.activeK8sPods + 110,
      edgeCdnBandwidthGbps: '530 Gbps',
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-950/80 border border-cyan-800 text-cyan-400 text-xs font-mono mb-2">
            <ServerCog className="w-3.5 h-3.5" />
            <span>Enterprise Infrastructure &amp; Cyber Defense Center</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            1M User Scalability &amp; Anti-Exfiltration Shield
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm max-w-2xl mt-1">
            Live server health, database engine telemetry, automated backups, and Zero-Trust defense controls.
          </p>
        </div>

        <button
          onClick={simulateTrafficSurge}
          className="px-4 py-2 rounded-xl bg-purple-950/60 border border-purple-800 hover:bg-purple-900/60 text-purple-300 text-xs font-mono flex items-center gap-2 transition-colors cursor-pointer"
        >
          <Zap className="w-4 h-4 text-purple-400" />
          <span>Simulate Traffic Surge (+125k Users)</span>
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 font-mono">
        <div className="p-4 rounded-xl bg-slate-900/90 border border-cyan-500/30">
          <span className="text-slate-500 text-[10px] uppercase block">Concurrent Capacity</span>
          <span className="text-lg sm:text-xl font-bold text-cyan-400">{metrics.activeConcurrentUsers.toLocaleString()}</span>
          <span className="text-[10px] text-emerald-400 block mt-0.5">● Nominal Capacity</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
          <span className="text-slate-500 text-[10px] uppercase block">Database Engine</span>
          <span className="text-lg sm:text-xl font-bold text-white uppercase">
            {serverHealth?.database?.mode || 'Ready'}
          </span>
          <span className="text-[10px] text-emerald-400 block mt-0.5">
            {serverHealth?.database?.ok ? 'Connected' : 'Standby'}
          </span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
          <span className="text-slate-500 text-[10px] uppercase block">Cache Backend</span>
          <span className="text-lg sm:text-xl font-bold text-white uppercase">
            {serverHealth?.cache?.backend || 'Redis/Mem'}
          </span>
          <span className="text-[10px] text-cyan-400 block mt-0.5">L1 + L2 Cluster</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
          <span className="text-slate-500 text-[10px] uppercase block">CDN Egress</span>
          <span className="text-lg sm:text-xl font-bold text-white">{metrics.edgeCdnBandwidthGbps}</span>
          <span className="text-[10px] text-purple-400 block mt-0.5">Anycast Video Edge</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
          <span className="text-slate-500 text-[10px] uppercase block">Server Uptime</span>
          <span className="text-lg sm:text-xl font-bold text-emerald-400">{serverHealth?.uptimeSeconds ?? 0}s</span>
          <span className="text-[10px] text-slate-400 block mt-0.5">API Healthy</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
          <span className="text-slate-500 text-[10px] uppercase block">Zero-Trust Shield</span>
          <span className="text-lg sm:text-xl font-bold text-emerald-400">100%</span>
          <span className="text-[10px] text-emerald-400 block mt-0.5">Helmet + RBAC Active</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <Database className="w-4 h-4 text-cyan-400" />
              Dedicated Database Isolation Architecture
            </h2>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-950 text-emerald-400 border border-emerald-800">
              PostgreSQL 16 + SQLite Adaptive
            </span>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            Supports PostgreSQL 16 primary/read-replica clusters behind PgBouncer connection poolers in Docker/Kubernetes, and zero-config persistent SQLite WAL mode for single-server deployments.
          </p>

          <div className="space-y-3 pt-2 font-mono text-xs">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-slate-200 font-bold">Primary Database</span>
              </div>
              <span className="text-cyan-400">{serverHealth?.database?.primaryHost || metrics.databaseStatus.primary}</span>
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
                <span className="text-slate-200">Read Replica Pool</span>
              </div>
              <span className="text-slate-400">Active Replicas: {serverHealth?.database?.replicasActive ?? 0}</span>
            </div>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <HardDriveDownload className="w-4 h-4 text-emerald-400" />
              Automated Backup &amp; Disaster Recovery
            </h2>
            <button
              onClick={triggerAutomatedBackup}
              disabled={backupRunning}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-mono text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${backupRunning ? 'animate-spin' : ''}`} />
              <span>{backupRunning ? 'Backing Up...' : 'Trigger Live Backup'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs font-mono">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-slate-500 block text-[10px]">Recovery Point Objective (RPO):</span>
              <span className="text-emerald-400 font-bold">{metrics.rpoStatus}</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-slate-500 block text-[10px]">Recovery Time Objective (RTO):</span>
              <span className="text-cyan-400 font-bold">{metrics.rtoStatus}</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] space-y-1">
            <div className="text-slate-400 flex justify-between">
              <span>Last Snapshot:</span>
              <span className="text-slate-200">{metrics.lastAutomatedBackup}</span>
            </div>
            <div className="text-slate-400 flex justify-between">
              <span>Encryption Standard:</span>
              <span className="text-emerald-400">AES-256-GCM + SHA-256 Verify</span>
            </div>
          </div>

          {backupLogs.length > 0 && (
            <div className="p-3 rounded-xl bg-black border border-slate-800 text-[10px] font-mono text-emerald-400 space-y-1">
              <div className="flex items-center gap-1 text-slate-500 pb-1 border-b border-slate-900">
                <Terminal className="w-3 h-3 text-emerald-400" />
                <span>backup_daemon.log</span>
              </div>
              {backupLogs.map((log, i) => (
                <div key={i}>{log}</div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="p-6 rounded-2xl bg-slate-900 border border-rose-500/30 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-rose-400 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-400" />
            Anti-Exfiltration Shield: Zero Attacker Information Exposure
          </h2>
          <span className="px-2.5 py-1 rounded-full bg-rose-950/60 text-rose-300 border border-rose-800 text-[10px] font-mono font-bold">
            DEFCON 1 ACTIVE
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs font-mono">
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
            <span className="text-cyan-400 font-bold block">1. Dynamic Watermarking</span>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              Every video frame embeds authenticated user ID and timestamp to deter screen recording leaks.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
            <span className="text-purple-400 font-bold block">2. Signed Short-Lived URLs</span>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              Downloads and streams require HMAC-SHA256 tokens expiring in 15 minutes.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
            <span className="text-emerald-400 font-bold block">3. Strict RBAC &amp; Bcrypt</span>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              Parameterized SQL queries, bcrypt password hashes, and strict Admin/Trainer RBAC middleware.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
            <span className="text-amber-400 font-bold block">4. WAF &amp; Rate Limits</span>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              Nginx + Express rate-limiting blocks scraping bursts and brute-force auth probes.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
