'use client';

import React, { useState, useMemo } from 'react';
import type { WazuhSecurityAlert } from '@/lib/wazuh/types/alerts';

interface AlertsViewProps {
  alerts: WazuhSecurityAlert[];
  isLoading?: boolean;
}

export function AlertsView({ alerts, isLoading = false }: AlertsViewProps) {
  const [levelFilter, setLevelFilter] = useState<'all' | 'critical' | 'high' | 'medium'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedAlertId, setExpandedAlertId] = useState<string | null>(null);

  const stats = useMemo(() => {
    return {
      total: alerts.length,
      critical: alerts.filter((a) => a.level >= 12).length,
      high: alerts.filter((a) => a.level >= 8 && a.level < 12).length,
      medium: alerts.filter((a) => a.level >= 4 && a.level < 8).length,
    };
  }, [alerts]);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return alerts.filter((a) => {
      let matchesLevel = true;
      if (levelFilter === 'critical') matchesLevel = a.level >= 12;
      else if (levelFilter === 'high') matchesLevel = a.level >= 8 && a.level < 12;
      else if (levelFilter === 'medium') matchesLevel = a.level >= 4 && a.level < 8;

      const matchesSearch =
        q === '' ||
        a.description.toLowerCase().includes(q) ||
        a.agent_name.toLowerCase().includes(q) ||
        a.rule_id.toString().includes(q) ||
        a.groups.some((g) => g.toLowerCase().includes(q)) ||
        (a.mitre?.technique && a.mitre.technique.some((t) => t.toLowerCase().includes(q)));

      return matchesLevel && matchesSearch;
    });
  }, [alerts, levelFilter, searchQuery]);

  const getLevelBadge = (level: number) => {
    if (level >= 12) {
      return (
        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[#e01e37]/20 text-[#e01e37] border border-[#e01e37]/40 flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-[#e01e37] animate-ping" />
          LVL {level}
        </span>
      );
    }
    if (level >= 8) {
      return (
        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/15 text-amber-500 border border-amber-500/30">
          LVL {level}
        </span>
      );
    }
    return (
      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-sky-500/15 text-sky-400 border border-sky-500/30">
        LVL {level}
      </span>
    );
  };

  return (
    <div className="space-y-4">
      {/* 1. Alerts Severity Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div
          onClick={() => setLevelFilter('all')}
          className={`p-3 rounded-lg bg-white dark:bg-[#0d1117] border cursor-pointer transition ${levelFilter === 'all' ? 'border-[#e01e37]' : 'border-zinc-200 dark:border-[#1c2738]'
            }`}
        >
          <span className="text-[10px] font-mono text-zinc-400 uppercase">Total Security Events</span>
          <div className="mt-1 font-mono text-2xl font-bold text-zinc-900 dark:text-white">
            {isLoading ? '...' : stats.total}
          </div>
        </div>

        <div
          onClick={() => setLevelFilter('critical')}
          className={`p-3 rounded-lg bg-white dark:bg-[#0d1117] border cursor-pointer transition ${levelFilter === 'critical' ? 'border-[#e01e37]' : 'border-zinc-200 dark:border-[#1c2738]'
            }`}
        >
          <span className="text-[10px] font-mono text-[#e01e37] uppercase font-semibold">Critical (Level 12+)</span>
          <div className="mt-1 font-mono text-2xl font-bold text-[#e01e37]">
            {isLoading ? '...' : stats.critical}
          </div>
        </div>

        <div
          onClick={() => setLevelFilter('high')}
          className={`p-3 rounded-lg bg-white dark:bg-[#0d1117] border cursor-pointer transition ${levelFilter === 'high' ? 'border-amber-500' : 'border-zinc-200 dark:border-[#1c2738]'
            }`}
        >
          <span className="text-[10px] font-mono text-amber-500 uppercase font-semibold">High (Level 8–11)</span>
          <div className="mt-1 font-mono text-2xl font-bold text-amber-500">
            {isLoading ? '...' : stats.high}
          </div>
        </div>

        <div
          onClick={() => setLevelFilter('medium')}
          className={`p-3 rounded-lg bg-white dark:bg-[#0d1117] border cursor-pointer transition ${levelFilter === 'medium' ? 'border-sky-500' : 'border-zinc-200 dark:border-[#1c2738]'
            }`}
        >
          <span className="text-[10px] font-mono text-sky-400 uppercase font-semibold">Medium (Level 4–7)</span>
          <div className="mt-1 font-mono text-2xl font-bold text-sky-400">
            {isLoading ? '...' : stats.medium}
          </div>
        </div>
      </div>

      {/* 2. Controls & Search */}
      <div className="p-3 rounded-lg bg-white dark:bg-[#0d1117] border border-zinc-200 dark:border-[#1c2738] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 font-mono text-xs">
          <span className="text-[10px] uppercase text-zinc-400 mr-1">Alert Level:</span>
          {(['all', 'critical', 'high', 'medium'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevelFilter(lvl)}
              className={`px-2.5 py-1 rounded text-xs font-mono font-medium transition cursor-pointer capitalize ${levelFilter === lvl
                  ? 'bg-[#e01e37] text-white'
                  : 'bg-zinc-100 dark:bg-[#131924] text-zinc-600 dark:text-zinc-400 hover:text-white'
                }`}
            >
              {lvl}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <input
            type="text"
            placeholder="Search rule, technique, description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-3 py-1.5 text-xs font-mono bg-zinc-50 dark:bg-[#07090e] border border-zinc-200 dark:border-[#1c2738] rounded-md text-zinc-900 dark:text-white placeholder-zinc-500 focus:outline-none focus:border-[#e01e37]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-zinc-400 hover:text-white cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* 3. High Density Alerts Stream */}
      <div className="rounded-lg border border-zinc-200 dark:border-[#1c2738] bg-white dark:bg-[#0d1117] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-12 px-4 text-center font-mono">
            <p className="text-xs text-zinc-500">No security alerts matched the criteria.</p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-[#1c2738] bg-zinc-50 dark:bg-[#07090e] text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                <th className="py-2.5 px-3">Timestamp</th>
                <th className="py-2.5 px-3">Level</th>
                <th className="py-2.5 px-3">Rule ID</th>
                <th className="py-2.5 px-3">Event Description</th>
                <th className="py-2.5 px-3">Agent</th>
                <th className="py-2.5 px-3">MITRE ATT&CK</th>
                <th className="py-2.5 px-3 text-right">Raw Log</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-[#1c2738] text-xs">
              {filtered.map((alert) => (
                <React.Fragment key={alert.id}>
                  <tr
                    onClick={() => setExpandedAlertId(expandedAlertId === alert.id ? null : alert.id)}
                    className="hover:bg-zinc-50 dark:hover:bg-[#131924]/60 transition cursor-pointer"
                  >
                    <td className="py-2.5 px-3 font-mono text-[11px] text-zinc-500 whitespace-nowrap">
                      {new Date(alert.timestamp).toLocaleTimeString([], { hour12: false })}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {getLevelBadge(alert.level)}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-zinc-800 dark:text-zinc-200 whitespace-nowrap">
                      #{alert.rule_id}
                    </td>
                    <td className="py-2.5 px-3 text-zinc-900 dark:text-zinc-100 max-w-md truncate font-medium">
                      {alert.description}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-zinc-600 dark:text-zinc-300 whitespace-nowrap">
                      {alert.agent_name}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {alert.mitre?.id ? (
                        <div className="flex items-center gap-1">
                          {alert.mitre.id.map((t) => (
                            <span key={t} className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-purple-500/15 text-purple-400 border border-purple-500/30">
                              {t}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[10px] text-zinc-500 font-mono">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <span className="text-[10px] font-mono text-[#e01e37] hover:underline">
                        {expandedAlertId === alert.id ? '▲ Hide' : '▼ View'}
                      </span>
                    </td>
                  </tr>

                  {/* Expanded Log View */}
                  {expandedAlertId === alert.id && (
                    <tr className="bg-zinc-100/50 dark:bg-[#07090e]/80">
                      <td colSpan={7} className="p-3 text-xs font-mono space-y-2 border-b border-zinc-200 dark:border-[#1c2738]">
                        <div className="flex flex-wrap items-center gap-3 text-[10px] text-zinc-400">
                          <span><strong>Decoder:</strong> {alert.decoder}</span>
                          <span>&bull;</span>
                          <span><strong>Source Location:</strong> {alert.location}</span>
                          <span>&bull;</span>
                          <span><strong>Groups:</strong> {alert.groups.join(', ')}</span>
                          {alert.mitre?.technique && (
                            <>
                              <span>&bull;</span>
                              <span><strong>Technique:</strong> {alert.mitre.technique.join(', ')}</span>
                            </>
                          )}
                        </div>
                        {alert.full_log && (
                          <div className="p-2.5 rounded bg-zinc-200 dark:bg-[#131924] border border-zinc-300 dark:border-[#1c2738] text-[11px] font-mono text-zinc-700 dark:text-zinc-300 select-all overflow-x-auto">
                            <code>{alert.full_log}</code>
                          </div>
                        )}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
