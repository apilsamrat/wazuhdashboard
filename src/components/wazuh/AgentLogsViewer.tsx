'use client';

import { useCallback, useEffect, useState } from 'react';
import type {
  AgentDeviceDetections,
  WazuhLogEntry,
} from '@/lib/wazuh/types/logs';

interface AgentLogsViewerProps {
  agentId: string;
  agentName?: string;
  osPlatform?: string;
}

export function AgentLogsViewer({
  agentId,
  agentName,
  osPlatform,
}: AgentLogsViewerProps) {
  // Category tabs: 'rootcheck' (Device Threats & Anomalies) | 'syscheck' (File Integrity) | 'sca' (CIS Benchmark) | 'daemon' (Manager Engine)
  const [activeCategory, setActiveCategory] = useState<'rootcheck' | 'syscheck' | 'sca' | 'daemon'>('rootcheck');

  // Device Detections State
  const [detections, setDetections] = useState<AgentDeviceDetections | null>(null);
  const [isLoadingDetections, setIsLoadingDetections] = useState(true);

  // Daemon Logs State
  const [logs, setLogs] = useState<WazuhLogEntry[]>([]);
  const [daemonTotal, setDaemonTotal] = useState(0);
  const [isLoadingDaemon, setIsLoadingDaemon] = useState(false);
  const [daemonScope, setDaemonScope] = useState<'agent' | 'all'>('agent');
  const [daemonLevel, setDaemonLevel] = useState<string>('all');

  // General Viewer State
  const [search, setSearch] = useState('');
  const [scaFilter, setScaFilter] = useState<'all' | 'failed' | 'passed'>('failed');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Fetch device detections (Rootcheck, Syscheck, SCA)
  const fetchDetections = useCallback(async (showLoading = false) => {
    if (showLoading) setIsLoadingDetections(true);
    try {
      const res = await fetch(`/api/wazuh/agents/${agentId}/detections`);
      const data = await res.json();
      if (res.ok && data.success) {
        setDetections(data.data);
        setLastRefreshed(new Date());
      }
    } catch (err) {
      console.error(`[AgentLogsViewer] Error fetching device detections:`, err);
    } finally {
      setIsLoadingDetections(false);
    }
  }, [agentId]);

  // Fetch daemon engine logs
  const fetchDaemonLogs = useCallback(async (showLoading = false) => {
    if (showLoading) setIsLoadingDaemon(true);
    try {
      const params = new URLSearchParams();
      params.set('limit', '100');
      params.set('scope', daemonScope);
      if (search.trim()) params.set('search', search.trim());
      if (daemonLevel !== 'all') params.set('level', daemonLevel);

      const res = await fetch(`/api/wazuh/agents/${agentId}/logs?${params.toString()}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setLogs(data.data?.logs || []);
        setDaemonTotal(data.data?.total || 0);
      }
    } catch (err) {
      console.error(`[AgentLogsViewer] Error fetching daemon logs:`, err);
    } finally {
      setIsLoadingDaemon(false);
    }
  }, [agentId, daemonScope, search, daemonLevel]);

  // Initial load
  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const [detRes, logsRes] = await Promise.all([
          fetch(`/api/wazuh/agents/${agentId}/detections`),
          fetch(`/api/wazuh/agents/${agentId}/logs?limit=100&scope=agent`),
        ]);

        const detData = await detRes.json();
        if (cancelled) return;
        if (detRes.ok && detData.success) {
          setDetections(detData.data);
          setLastRefreshed(new Date());
        }

        const logsData = await logsRes.json();
        if (cancelled) return;
        if (logsRes.ok && logsData.success) {
          setLogs(logsData.data?.logs || []);
          setDaemonTotal(logsData.data?.total || 0);
        }
      } catch (err) {
        console.error(`[AgentLogsViewer] Error loading initial logs:`, err);
      } finally {
        if (!cancelled) {
          setIsLoadingDetections(false);
          setIsLoadingDaemon(false);
        }
      }
    }

    init();

    return () => {
      cancelled = true;
    };
  }, [agentId]);

  // Auto-refresh timer (5s)
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      fetchDetections(false);
      fetchDaemonLogs(false);
    }, 5000);
    return () => clearInterval(interval);
  }, [autoRefresh, fetchDetections, fetchDaemonLogs]);

  const handleTriggerRestart = async () => {
    setActionLoading('restart');
    setActionMessage(null);
    try {
      const res = await fetch(`/api/wazuh/agents/${agentId}/restart`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error?.message || 'Failed to send restart command.');
      }
      setActionMessage('Restart command dispatched! Watching for reconnection logs...');
      setTimeout(() => {
        fetchDetections(false);
        fetchDaemonLogs(false);
      }, 3000);
      setTimeout(() => {
        setActionMessage(null);
      }, 6000);
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'Error sending restart command.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleTriggerScan = async () => {
    setActionLoading('scan');
    setActionMessage(null);
    try {
      const res = await fetch(`/api/wazuh/agents/${agentId}/scan`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error?.message || 'Failed to trigger integrity scan.');
      }
      setActionMessage('Syscheck integrity scan dispatched! Endpoint scanning files...');
      setTimeout(() => {
        fetchDetections(false);
        fetchDaemonLogs(false);
      }, 3000);
      setTimeout(() => {
        setActionMessage(null);
      }, 6000);
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'Error triggering scan.');
    } finally {
      setActionLoading(null);
    }
  };

  const copyToClipboard = (text: string, targetKey: string) => {
    navigator.clipboard.writeText(text);
    setCopiedTarget(targetKey);
    setTimeout(() => {
      setCopiedTarget((current) => (current === targetKey ? null : current));
    }, 2000);
  };

  // Local log file reference based on OS
  const localLogInfo = (() => {
    const p = (osPlatform || '').toLowerCase();
    if (p.includes('windows')) {
      return {
        os: 'Windows Endpoint',
        path: 'C:\\Program Files (x86)\\ossec-agent\\ossec.log',
        command: 'Get-Content "C:\\Program Files (x86)\\ossec-agent\\ossec.log" -Wait -Tail 50',
      };
    }
    if (p.includes('darwin') || p.includes('mac')) {
      return {
        os: 'macOS Endpoint',
        path: '/Library/Ossec/logs/ossec.log',
        command: 'sudo tail -f /Library/Ossec/logs/ossec.log',
      };
    }
    return {
      os: 'Linux Endpoint',
      path: '/var/ossec/logs/ossec.log',
      command: 'sudo tail -f /var/ossec/logs/ossec.log',
    };
  })();

  // Filter rootcheck findings by search
  const filteredRootchecks = (detections?.rootcheck.findings || []).filter((f) => {
    if (!search.trim()) return true;
    return f.log.toLowerCase().includes(search.toLowerCase());
  });

  // Filter syscheck files by search
  const filteredSyschecks = (detections?.syscheck.files || []).filter((f) => {
    if (!search.trim()) return true;
    return f.file.toLowerCase().includes(search.toLowerCase());
  });

  // Filter sca checks by search and result
  const filteredScaChecks = (detections?.sca.checks || []).filter((c) => {
    if (scaFilter !== 'all' && c.result !== scaFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return c.title.toLowerCase().includes(q) || c.description.toLowerCase().includes(q);
  });

  const rootcheckTotal = detections?.rootcheck.total || 0;
  const syscheckTotal = detections?.syscheck.total || 0;
  const scaTotal = detections?.sca.total || 0;
  const scaScore = detections?.sca.policies?.[0]?.score ?? null;

  return (
    <div className="space-y-5">
      {/* Top Banner: Device Security Telemetry Summary & Action Triggers */}
      <div className="p-5 rounded-2xl bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Live Device Security Logs & Detections</h3>
              <span className="px-2 py-0.5 rounded text-[10px] bg-indigo-500/10 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300 font-mono border border-indigo-500/20">
                {agentName || agentId}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1 max-w-2xl leading-relaxed">
              Events detected by the Wazuh security engine directly on this host: Rootkit anomalies, File Integrity changes, and CIS security benchmarks.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleTriggerScan}
              disabled={actionLoading !== null}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-md shadow-indigo-600/20"
            >
              {actionLoading === 'scan' ? (
                <span className="animate-spin">↻</span>
              ) : (
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              )}
              <span>Run Integrity Scan</span>
            </button>

            {agentId !== '000' && (
              <button
                type="button"
                onClick={handleTriggerRestart}
                disabled={actionLoading !== null}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-amber-800 dark:text-amber-300 border border-amber-500/30 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {actionLoading === 'restart' ? (
                  <span className="animate-spin text-amber-500">↻</span>
                ) : (
                  <svg className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                )}
                <span>Restart Agent</span>
              </button>
            )}
          </div>
        </div>

        {actionMessage && (
          <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-500/30 text-xs text-indigo-800 dark:text-indigo-300 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-ping" />
            <span>{actionMessage}</span>
          </div>
        )}

        {/* Metric Badges for Detected Categories */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-slate-200 dark:border-zinc-800/60 text-xs">
          <div
            onClick={() => setActiveCategory('rootcheck')}
            className={`p-3 rounded-xl border transition cursor-pointer ${activeCategory === 'rootcheck'
              ? 'bg-amber-500/10 border-amber-500/40 text-amber-800 dark:text-amber-300 shadow-sm'
              : 'bg-slate-50 dark:bg-zinc-900/60 border-slate-200 dark:border-zinc-800/60 text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
              }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] block">Threats & Anomalies</span>
              <span className="px-1.5 py-0.2 rounded font-mono font-bold text-xs bg-amber-500/20 text-amber-700 dark:text-amber-400">
                {rootcheckTotal}
              </span>
            </div>
            <span className="font-semibold text-slate-900 dark:text-white block mt-1">Rootcheck Detections</span>
          </div>

          <div
            onClick={() => setActiveCategory('syscheck')}
            className={`p-3 rounded-xl border transition cursor-pointer ${activeCategory === 'syscheck'
              ? 'bg-indigo-500/10 border-indigo-500/40 text-indigo-800 dark:text-indigo-300 shadow-sm'
              : 'bg-slate-50 dark:bg-zinc-900/60 border-slate-200 dark:border-zinc-800/60 text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
              }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] block">File Integrity (FIM)</span>
              <span className="px-1.5 py-0.2 rounded font-mono font-bold text-xs bg-indigo-500/20 text-indigo-700 dark:text-indigo-400">
                {syscheckTotal}
              </span>
            </div>
            <span className="font-semibold text-slate-900 dark:text-white block mt-1">Monitored Files</span>
          </div>

          <div
            onClick={() => setActiveCategory('sca')}
            className={`p-3 rounded-xl border transition cursor-pointer ${activeCategory === 'sca'
              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-800 dark:text-emerald-300 shadow-sm'
              : 'bg-slate-50 dark:bg-zinc-900/60 border-slate-200 dark:border-zinc-800/60 text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
              }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] block">CIS Compliance</span>
              <span className="px-1.5 py-0.2 rounded font-mono font-bold text-xs bg-emerald-500/20 text-emerald-700 dark:text-emerald-400">
                {scaScore !== null ? `${scaScore}%` : `${scaTotal} checks`}
              </span>
            </div>
            <span className="font-semibold text-slate-900 dark:text-white block mt-1">SCA Benchmark</span>
          </div>

          <div
            onClick={() => setActiveCategory('daemon')}
            className={`p-3 rounded-xl border transition cursor-pointer ${activeCategory === 'daemon'
              ? 'bg-sky-500/10 border-sky-500/40 text-sky-800 dark:text-sky-300 shadow-sm'
              : 'bg-slate-50 dark:bg-zinc-900/60 border-slate-200 dark:border-zinc-800/60 text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
              }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] block">Manager Daemon</span>
              <span className="px-1.5 py-0.2 rounded font-mono font-bold text-xs bg-sky-500/20 text-sky-700 dark:text-sky-400">
                {daemonTotal}
              </span>
            </div>
            <span className="font-semibold text-slate-900 dark:text-white block mt-1">Engine Logs</span>
          </div>
        </div>
      </div>

      {/* Control Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-xs shadow-sm">
        {/* Category Specific Subfilters */}
        <div className="flex flex-wrap items-center gap-2">
          {activeCategory === 'sca' && (
            <div className="inline-flex rounded-lg bg-slate-100 dark:bg-zinc-900 p-1 border border-slate-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setScaFilter('failed')}
                className={`px-3 py-1 rounded-md font-medium cursor-pointer transition ${scaFilter === 'failed' ? 'bg-rose-600 text-white shadow' : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
              >
                Failed Checks
              </button>
              <button
                type="button"
                onClick={() => setScaFilter('passed')}
                className={`px-3 py-1 rounded-md font-medium cursor-pointer transition ${scaFilter === 'passed' ? 'bg-emerald-600 text-white shadow' : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
              >
                Passed Checks
              </button>
              <button
                type="button"
                onClick={() => setScaFilter('all')}
                className={`px-3 py-1 rounded-md font-medium cursor-pointer transition ${scaFilter === 'all' ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
              >
                All Checks
              </button>
            </div>
          )}

          {activeCategory === 'daemon' && (
            <>
              {agentId !== '000' && (
                <div className="inline-flex rounded-lg bg-slate-100 dark:bg-zinc-900 p-1 border border-slate-200 dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setDaemonScope('agent')}
                    className={`px-3 py-1 rounded-md font-medium cursor-pointer transition ${daemonScope === 'agent' ? 'bg-indigo-600 text-white shadow' : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                  >
                    Agent Events
                  </button>
                  <button
                    type="button"
                    onClick={() => setDaemonScope('all')}
                    className={`px-3 py-1 rounded-md font-medium cursor-pointer transition ${daemonScope === 'all' ? 'bg-indigo-600 text-white shadow' : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                  >
                    All Manager Logs
                  </button>
                </div>
              )}

              <div className="inline-flex rounded-lg bg-slate-100 dark:bg-zinc-900 p-1 border border-slate-200 dark:border-zinc-800">
                {['all', 'info', 'warning', 'error'].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setDaemonLevel(lvl)}
                    className={`px-2.5 py-1 rounded-md capitalize font-medium cursor-pointer transition ${daemonLevel === lvl ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </>
          )}

          {/* Search Input */}
          <div className="relative min-w-[220px]">
            <input
              type="text"
              placeholder={`Search ${activeCategory}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-xs"
            />
            <svg
              className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 absolute left-2.5 top-2.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 dark:text-zinc-500 dark:hover:text-zinc-300"
              >
                ×
              </button>
            )}
          </div>
        </div>

        {/* Live Auto-Refresh & Indicator */}
        <div className="flex items-center gap-3 shrink-0">
          <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-zinc-400 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded bg-white dark:bg-zinc-900 border-slate-300 dark:border-zinc-700 text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5 cursor-pointer"
            />
            <span>Auto-refresh (5s)</span>
          </label>

          {lastRefreshed && (
            <span className="text-[11px] text-slate-400 dark:text-zinc-500">
              Updated: {lastRefreshed.toLocaleTimeString()}
            </span>
          )}
        </div>
      </div>

      {/* VIEW 1: ROOTCHECK / THREAT & ANOMALY DETECTIONS */}
      {activeCategory === 'rootcheck' && (
        <div className="rounded-2xl bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 overflow-hidden shadow-sm">
          <div className="px-5 py-3 bg-slate-50 dark:bg-zinc-900/80 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-amber-500 dark:bg-amber-400" />
              Detected Security Anomalies & Rootkit Findings ({filteredRootchecks.length})
            </span>
            <span className="text-slate-500 dark:text-zinc-500 text-[11px]">
              Inspected by Wazuh Rootcheck engine
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-zinc-800/60 max-h-[550px] overflow-y-auto">
            {isLoadingDetections && !detections ? (
              <div className="py-16 text-center text-xs text-slate-400 dark:text-zinc-500">Loading device anomaly findings...</div>
            ) : filteredRootchecks.length === 0 ? (
              <div className="py-16 text-center space-y-2">
                <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">✓ No Anomalies Found</p>
                <p className="text-xs text-slate-500 dark:text-zinc-500">No rootkit or trojan port anomalies detected for this host.</p>
              </div>
            ) : (
              filteredRootchecks.map((finding, idx) => {
                const key = `rc-${idx}`;
                return (
                  <div key={key} className="p-4 hover:bg-slate-50/80 dark:hover:bg-zinc-900/40 transition space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 flex-1">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300 border border-amber-500/30 shrink-0 mt-0.5">
                          {finding.status || 'Active'}
                        </span>
                        <p className="font-mono text-xs text-slate-800 dark:text-zinc-200 break-all select-all font-medium leading-relaxed">
                          {finding.log}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => copyToClipboard(finding.log, key)}
                        className="text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300 transition shrink-0 cursor-pointer font-medium"
                      >
                        {copiedTarget === key ? '✓ Copied' : 'Copy'}
                      </button>
                    </div>

                    <div className="flex items-center gap-4 text-[11px] text-slate-400 dark:text-zinc-500 font-mono pl-16">
                      <span>First Detected: {new Date(finding.date_first).toLocaleString()}</span>
                      <span>Last Verified: {new Date(finding.date_last).toLocaleString()}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* VIEW 2: SYSCHECK / FILE INTEGRITY MONITORING (FIM) */}
      {activeCategory === 'syscheck' && (
        <div className="rounded-2xl bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 overflow-hidden shadow-sm">
          <div className="px-5 py-3 bg-slate-50 dark:bg-zinc-900/80 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-indigo-500 dark:bg-indigo-400" />
              File Integrity Monitoring (FIM) Detections ({filteredSyschecks.length} of {syscheckTotal})
            </span>
            <span className="text-slate-500 dark:text-zinc-500 text-[11px]">
              Cryptographic hashes & modification history
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-zinc-800/60 max-h-[550px] overflow-y-auto">
            {isLoadingDetections && !detections ? (
              <div className="py-16 text-center text-xs text-slate-400 dark:text-zinc-500">Loading FIM monitored files...</div>
            ) : filteredSyschecks.length === 0 ? (
              <div className="py-16 text-center space-y-2">
                <p className="text-sm font-semibold text-slate-700 dark:text-zinc-300">No Monitored Files Found</p>
                <p className="text-xs text-slate-500 dark:text-zinc-500">Click &quot;Run Integrity Scan&quot; above to dispatch a file integrity scan.</p>
              </div>
            ) : (
              filteredSyschecks.map((file, idx) => {
                const key = `fim-${idx}`;
                return (
                  <div key={key} className="p-4 hover:bg-slate-50/80 dark:hover:bg-zinc-900/40 transition space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 flex-1">
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-indigo-500/10 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300 border border-indigo-500/30">
                          {file.perm || 'rwxr-xr-x'}
                        </span>
                        <span className="font-mono text-xs font-semibold text-slate-900 dark:text-white break-all select-all">
                          {file.file}
                        </span>
                        {file.changes && file.changes > 0 && (
                          <span className="px-1.5 py-0.2 rounded text-[10px] bg-rose-500/10 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300 border border-rose-500/20">
                            {file.changes} changes
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => copyToClipboard(file.sha256 || file.file, key)}
                        className="text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300 transition shrink-0 cursor-pointer font-medium"
                      >
                        {copiedTarget === key ? '✓ Copied' : 'Copy Hash'}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono text-slate-600 dark:text-zinc-400 bg-slate-50 dark:bg-zinc-900/50 p-2.5 rounded-lg border border-slate-200 dark:border-zinc-900">
                      <div>
                        <span className="text-slate-400 dark:text-zinc-500 block text-[10px]">Owner</span>
                        <span>{file.uname || 'root'}:{file.gname || 'wheel'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 dark:text-zinc-500 block text-[10px]">Size</span>
                        <span>{file.size ? `${(file.size / 1024).toFixed(1)} KB` : 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 dark:text-zinc-500 block text-[10px]">Scanned Date</span>
                        <span>{new Date(file.date).toLocaleDateString()}</span>
                      </div>
                      <div className="truncate">
                        <span className="text-slate-400 dark:text-zinc-500 block text-[10px]">SHA256</span>
                        <span className="truncate block" title={file.sha256}>{file.sha256 || 'N/A'}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* VIEW 3: SCA / CIS BENCHMARK DETECTIONS */}
      {activeCategory === 'sca' && (
        <div className="rounded-2xl bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 overflow-hidden shadow-sm space-y-4">
          {detections?.sca.policies && detections.sca.policies.length > 0 && (
            <div className="p-4 bg-slate-50 dark:bg-zinc-900/80 border-b border-slate-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div>
                <span className="font-semibold text-slate-900 dark:text-white block text-sm">
                  {detections.sca.policies[0].name}
                </span>
                <span className="text-slate-500 dark:text-zinc-400 text-[11px]">
                  Policy ID: {detections.sca.policies[0].policy_id}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 rounded-xl text-xs font-bold bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 border border-emerald-500/30">
                  Compliance Score: {detections.sca.policies[0].score}%
                </span>
                <span className="text-rose-600 dark:text-rose-400 font-semibold">{detections.sca.policies[0].fail} Failed</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{detections.sca.policies[0].pass} Passed</span>
              </div>
            </div>
          )}

          <div className="divide-y divide-slate-100 dark:divide-zinc-800/60 max-h-[550px] overflow-y-auto px-4">
            {isLoadingDetections && !detections ? (
              <div className="py-16 text-center text-xs text-slate-400 dark:text-zinc-500">Loading CIS benchmark findings...</div>
            ) : filteredScaChecks.length === 0 ? (
              <div className="py-16 text-center text-xs text-slate-400 dark:text-zinc-500">No checks match the current filter.</div>
            ) : (
              filteredScaChecks.map((check) => (
                <div key={check.id} className="py-3.5 space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${check.result === 'passed'
                          ? 'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 border border-emerald-500/30'
                          : 'bg-rose-500/10 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400 border border-rose-500/30'
                          }`}
                      >
                        {check.result}
                      </span>
                      <h5 className="font-semibold text-slate-900 dark:text-white">{check.title}</h5>
                    </div>
                    <span className="text-slate-400 dark:text-zinc-500 font-mono text-[10px]">ID: {check.id}</span>
                  </div>

                  <p className="text-slate-600 dark:text-zinc-400 text-[11px] pl-14 leading-relaxed">
                    {check.description}
                  </p>

                  {check.remediation && check.result === 'failed' && (
                    <div className="ml-14 p-2.5 rounded-lg bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 block">
                        Remediation Fix:
                      </span>
                      <p className="text-[11px] text-slate-800 dark:text-zinc-300 font-mono select-all">
                        {check.remediation}
                      </p>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* VIEW 4: MANAGER DAEMON LOGS */}
      {activeCategory === 'daemon' && (
        <div className="rounded-2xl bg-slate-950 dark:bg-zinc-950 border border-slate-800 dark:border-zinc-800 overflow-hidden shadow-2xl font-mono text-xs">
          <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900/90 dark:bg-zinc-900/80 border-b border-slate-800 dark:border-zinc-800 text-[11px] text-zinc-400">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80 inline-block" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500/80 inline-block" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80 inline-block" />
              <span className="ml-2 font-medium text-slate-300 dark:text-zinc-300">
                wazuh-manager / logs {daemonScope === 'agent' ? `• filter: ${agentName || agentId}` : '• all'}
              </span>
            </div>
            <span className="text-[10px] text-zinc-500">Live Engine Telemetry</span>
          </div>

          <div className="max-h-[500px] min-h-[240px] overflow-y-auto p-3 space-y-1 divide-y divide-zinc-900/60">
            {isLoadingDaemon && logs.length === 0 ? (
              <div className="py-16 text-center text-zinc-400 text-xs">Streaming logs from Wazuh Manager...</div>
            ) : logs.length === 0 ? (
              <div className="py-16 text-center space-y-2">
                <p className="text-zinc-300 text-xs font-medium">No manager daemon logs matching filter.</p>
                <p className="text-zinc-500 text-[11px]">Click &quot;Restart Agent&quot; or toggle to &quot;All Manager Logs&quot;.</p>
              </div>
            ) : (
              logs.map((log, idx) => (
                <div key={`d-${idx}`} className="pt-1.5 first:pt-0 flex items-start gap-2 text-[11px] p-1.5 hover:bg-zinc-900/60 rounded">
                  <span className="text-zinc-500 text-[10px] whitespace-nowrap">{new Date(log.timestamp).toLocaleTimeString()}</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] uppercase font-semibold text-cyan-400 bg-cyan-500/10 border border-cyan-500/20">{log.level}</span>
                  {log.tag && <span className="px-1.5 py-0.2 rounded text-[10px] bg-zinc-900 text-zinc-400 border border-zinc-800">{log.tag}</span>}
                  <span className="text-zinc-200 select-all break-all flex-1">{log.description.trim()}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Local Agent Direct Log Guide */}
      <div className="p-4 rounded-xl bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 space-y-2 text-xs shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="p-1 rounded-md bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </span>
            <span className="font-semibold text-slate-800 dark:text-zinc-200">
              Direct Host Logs: {localLogInfo.os}
            </span>
          </div>
          <button
            type="button"
            onClick={() => copyToClipboard(localLogInfo.command, 'local-cmd')}
            className="text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300 font-medium cursor-pointer"
          >
            {copiedTarget === 'local-cmd' ? '✓ Copied' : 'Copy Command'}
          </button>
        </div>
        <p className="text-[11px] text-slate-500 dark:text-zinc-400">
          To stream raw live agent daemon events directly on the machine in Terminal / PowerShell:
        </p>
        <div className="p-2.5 rounded-lg bg-slate-900 dark:bg-zinc-900 border border-slate-800 dark:border-zinc-800 font-mono text-[11px] text-emerald-400 dark:text-zinc-300 select-all overflow-x-auto">
          {localLogInfo.command}
        </div>
      </div>
    </div>
  );
}
