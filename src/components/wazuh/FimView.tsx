'use client';

import React, { useState, useMemo } from 'react';
import type { FimEvent, FimEventType } from '@/lib/wazuh/types/fim';

interface FimViewProps {
  events: FimEvent[];
}

export function FimView({ events }: FimViewProps) {
  const [eventTypeFilter, setEventTypeFilter] = useState<'all' | FimEventType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const stats = useMemo(() => {
    return {
      total: events.length,
      modified: events.filter((e) => e.event_type === 'modified').length,
      added: events.filter((e) => e.event_type === 'added').length,
      deleted: events.filter((e) => e.event_type === 'deleted').length,
    };
  }, [events]);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return events.filter((e) => {
      const matchesType = eventTypeFilter === 'all' || e.event_type === eventTypeFilter;
      const matchesSearch =
        q === '' ||
        e.file_path.toLowerCase().includes(q) ||
        e.agent_name.toLowerCase().includes(q) ||
        (e.user_name && e.user_name.toLowerCase().includes(q));
      return matchesType && matchesSearch;
    });
  }, [events, eventTypeFilter, searchQuery]);

  const getEventBadge = (type: FimEventType) => {
    switch (type) {
      case 'modified':
        return (
          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/15 text-amber-500 border border-amber-500/30 uppercase">
            MODIFIED
          </span>
        );
      case 'added':
        return (
          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 uppercase">
            ADDED
          </span>
        );
      case 'deleted':
        return (
          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30 uppercase">
            DELETED
          </span>
        );
    }
  };

  return (
    <div className="space-y-4 font-mono">
      {/* 1. FIM KPI Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div
          onClick={() => setEventTypeFilter('all')}
          className={`p-3 rounded-lg bg-white dark:bg-[#0d1117] border cursor-pointer transition ${
            eventTypeFilter === 'all' ? 'border-[#e01e37]' : 'border-zinc-200 dark:border-[#1c2738]'
          }`}
        >
          <span className="text-[10px] text-zinc-400 uppercase">Integrity Events</span>
          <div className="mt-1 text-2xl font-bold text-zinc-900 dark:text-white">
            {stats.total}
          </div>
        </div>

        <div
          onClick={() => setEventTypeFilter('modified')}
          className={`p-3 rounded-lg bg-white dark:bg-[#0d1117] border cursor-pointer transition ${
            eventTypeFilter === 'modified' ? 'border-amber-500' : 'border-zinc-200 dark:border-[#1c2738]'
          }`}
        >
          <span className="text-[10px] text-amber-500 uppercase">Modified Files</span>
          <div className="mt-1 text-2xl font-bold text-amber-500">
            {stats.modified}
          </div>
        </div>

        <div
          onClick={() => setEventTypeFilter('added')}
          className={`p-3 rounded-lg bg-white dark:bg-[#0d1117] border cursor-pointer transition ${
            eventTypeFilter === 'added' ? 'border-emerald-500' : 'border-zinc-200 dark:border-[#1c2738]'
          }`}
        >
          <span className="text-[10px] text-emerald-400 uppercase">Added Files</span>
          <div className="mt-1 text-2xl font-bold text-emerald-400">
            {stats.added}
          </div>
        </div>

        <div
          onClick={() => setEventTypeFilter('deleted')}
          className={`p-3 rounded-lg bg-white dark:bg-[#0d1117] border cursor-pointer transition ${
            eventTypeFilter === 'deleted' ? 'border-rose-500' : 'border-zinc-200 dark:border-[#1c2738]'
          }`}
        >
          <span className="text-[10px] text-rose-400 uppercase">Deleted Files</span>
          <div className="mt-1 text-2xl font-bold text-rose-400">
            {stats.deleted}
          </div>
        </div>
      </div>

      {/* 2. Controls & Search */}
      <div className="p-3 rounded-lg bg-white dark:bg-[#0d1117] border border-zinc-200 dark:border-[#1c2738] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <span className="text-[10px] uppercase text-zinc-400 mr-1">Event Type:</span>
          {(['all', 'modified', 'added', 'deleted'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setEventTypeFilter(t)}
              className={`px-2.5 py-1 rounded text-xs font-medium transition cursor-pointer capitalize ${
                eventTypeFilter === t
                  ? 'bg-[#e01e37] text-white'
                  : 'bg-zinc-100 dark:bg-[#131924] text-zinc-600 dark:text-zinc-400 hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder="Search file path, agent, user..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-3 py-1.5 text-xs bg-zinc-50 dark:bg-[#07090e] border border-zinc-200 dark:border-[#1c2738] rounded-md text-zinc-900 dark:text-white placeholder-zinc-500 focus:outline-none focus:border-[#e01e37]"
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

      {/* 3. High Density FIM Events Table */}
      <div className="rounded-lg border border-zinc-200 dark:border-[#1c2738] bg-white dark:bg-[#0d1117] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-12 px-4 text-center">
            <p className="text-xs text-zinc-500">No file integrity monitoring events found.</p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-[#1c2738] bg-zinc-50 dark:bg-[#07090e] text-[10px] uppercase tracking-wider text-zinc-400">
                <th className="py-2.5 px-3">Timestamp</th>
                <th className="py-2.5 px-3">Event</th>
                <th className="py-2.5 px-3">File Path</th>
                <th className="py-2.5 px-3">Agent</th>
                <th className="py-2.5 px-3">Owner</th>
                <th className="py-2.5 px-3">Size</th>
                <th className="py-2.5 px-3 text-right">Checksum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-[#1c2738]">
              {filtered.map((item) => (
                <React.Fragment key={item.id}>
                  <tr
                    onClick={() => setExpandedId(expandedId === item.id ? null : item.id)}
                    className="hover:bg-zinc-50 dark:hover:bg-[#131924]/60 transition cursor-pointer"
                  >
                    <td className="py-2.5 px-3 text-[11px] text-zinc-400 whitespace-nowrap">
                      {new Date(item.timestamp).toLocaleTimeString([], { hour12: false })}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {getEventBadge(item.event_type)}
                    </td>
                    <td className="py-2.5 px-3 text-zinc-900 dark:text-zinc-100 font-semibold max-w-sm truncate">
                      {item.file_path}
                    </td>
                    <td className="py-2.5 px-3 text-zinc-500 whitespace-nowrap">
                      {item.agent_name}
                    </td>
                    <td className="py-2.5 px-3 text-zinc-400 whitespace-nowrap">
                      {item.user_name || 'root'}{item.group_name ? `:${item.group_name}` : ''}
                    </td>
                    <td className="py-2.5 px-3 text-zinc-400 whitespace-nowrap">
                      {item.size_bytes ? `${(item.size_bytes / 1024).toFixed(1)} KB` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap text-[#e01e37] hover:underline">
                      {expandedId === item.id ? '▲ Hide Diff' : '▼ Hash Diff'}
                    </td>
                  </tr>

                  {expandedId === item.id && (
                    <tr className="bg-zinc-100/50 dark:bg-[#07090e]/80">
                      <td colSpan={7} className="p-3 text-[11px] space-y-1.5 border-b border-zinc-200 dark:border-[#1c2738]">
                        <div className="flex items-center gap-2">
                          <span className="text-zinc-500 uppercase font-bold text-[10px]">Permissions:</span>
                          <span className="text-zinc-300">{item.permissions || '-rw-r--r--'}</span>
                        </div>
                        {item.sha256_before && (
                          <div className="text-[10px] text-zinc-400">
                            <span className="text-rose-400 font-bold">SHA256 (Before):</span> {item.sha256_before}
                          </div>
                        )}
                        {item.sha256_after && (
                          <div className="text-[10px] text-zinc-400">
                            <span className="text-emerald-400 font-bold">SHA256 (After):</span> {item.sha256_after}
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
