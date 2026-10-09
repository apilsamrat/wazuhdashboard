'use client';

import React, { useState } from 'react';
import type { WazuhGroup } from '@/lib/wazuh/types/groups';

interface GroupsListProps {
  groups: WazuhGroup[];
  isLoading: boolean;
  onRefresh: () => void;
}

export function GroupsList({ groups, isLoading, onRefresh }: GroupsListProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newGroupName.trim();
    if (!cleanName) return;

    if (/\s/.test(cleanName)) {
      const suggested = cleanName.replace(/\s+/g, '-');
      setError(`Group name cannot contain spaces. Recommended: "${suggested}".`);
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/wazuh/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ group_id: cleanName }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error?.message || 'Failed to create group on Wazuh Manager.');
      }

      setNewGroupName('');
      setIsCreating(false);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error creating group.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header bar */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
            Agent Configuration Groups
          </h3>
          <p className="text-[11px] font-mono text-zinc-500">
            Group policies, centralized agent configuration, and rule bundles.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsCreating(!isCreating)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-medium rounded-md bg-[#e01e37] hover:bg-[#c1121f] text-white transition cursor-pointer"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
          </svg>
          {isCreating ? 'Cancel' : 'New Group'}
        </button>
      </div>

      {/* Creation form */}
      {isCreating && (
        <form
          onSubmit={handleCreateGroup}
          className="p-3.5 rounded-lg bg-white dark:bg-[#0d1117] border border-zinc-200 dark:border-[#1c2738] space-y-2.5 animate-in fade-in"
        >
          <h4 className="text-xs font-mono font-semibold text-zinc-800 dark:text-zinc-200">
            Define Group Identifier
          </h4>
          {error && <p className="text-xs font-mono text-rose-500">{error}</p>}
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="e.g. database-nodes, edge-gateways, webservers"
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              required
              className="flex-1 px-3 py-1.5 text-xs font-mono bg-zinc-50 dark:bg-[#07090e] border border-zinc-200 dark:border-[#1c2738] rounded-md text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-[#e01e37]"
            />
            <button
              type="submit"
              disabled={isSubmitting || !newGroupName.trim()}
              className="px-3.5 py-1.5 text-xs font-mono font-semibold rounded-md bg-[#e01e37] hover:bg-[#c1121f] text-white disabled:opacity-50 transition cursor-pointer"
            >
              {isSubmitting ? 'Creating...' : 'Create Group'}
            </button>
          </div>
        </form>
      )}

      {/* Groups Table */}
      <div className="rounded-lg border border-zinc-200 dark:border-[#1c2738] bg-white dark:bg-[#0d1117] overflow-hidden">
        {isLoading && groups.length === 0 ? (
          <div className="p-6 space-y-3">
            <div className="h-4 w-40 bg-zinc-200 dark:bg-[#1c2738] rounded animate-pulse" />
            <div className="h-10 w-full bg-zinc-100 dark:bg-[#131924] rounded animate-pulse" />
          </div>
        ) : groups.length === 0 ? (
          <div className="py-12 px-4 text-center font-mono">
            <p className="text-xs text-zinc-500">No configuration groups defined.</p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-[#1c2738] bg-zinc-50 dark:bg-[#07090e] text-[10px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                <th className="py-2.5 px-3">Group Name</th>
                <th className="py-2.5 px-3">Assigned Agents</th>
                <th className="py-2.5 px-3 text-right">Policy Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-[#1c2738] text-xs">
              {groups.map((group) => (
                <tr key={group.name} className="hover:bg-zinc-50 dark:hover:bg-[#131924]/60 transition">
                  <td className="py-2.5 px-3 font-mono font-medium text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                    <span className="p-1 rounded bg-zinc-100 dark:bg-[#131924] border border-zinc-200 dark:border-[#1c2738]">
                      <svg className="w-3.5 h-3.5 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2" />
                      </svg>
                    </span>
                    {group.name}
                    {group.name === 'default' && (
                      <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-zinc-200 dark:bg-[#1c2738] text-zinc-600 dark:text-zinc-300">
                        Default
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-xs text-zinc-600 dark:text-zinc-300">
                    {group.count ?? 0} {group.count === 1 ? 'agent' : 'agents'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                    Active Bundle
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
