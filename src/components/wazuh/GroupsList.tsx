'use client';

import { useState } from 'react';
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
      console.warn('[GroupsList] ⚠ Group ID cannot contain spaces. Suggested:', suggested);
      setError(`Group name cannot contain spaces. Try "${suggested}".`);
      return;
    }

    setIsSubmitting(true);
    setError(null);
    console.log(`[GroupsList] → Creating new group "${cleanName}"`);

    try {
      const res = await fetch('/api/wazuh/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ group_id: cleanName }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        console.error('[GroupsList] ✗ Create group failed:', data);
        throw new Error(data.error?.message || 'Failed to create group.');
      }

      console.log(`[GroupsList] ✓ Group "${cleanName}" created successfully:`, data);
      setNewGroupName('');
      setIsCreating(false);
      onRefresh();
    } catch (err) {
      console.error('[GroupsList] ✗ Error creating group:', err);
      setError(err instanceof Error ? err.message : 'Error creating group.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">Agent Groups</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Organize endpoints into groups for shared configurations and policy rules.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsCreating(!isCreating)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-800 border border-zinc-200 dark:border-transparent dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-white transition cursor-pointer shadow-sm"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
          </svg>
          {isCreating ? 'Cancel' : 'New Group'}
        </button>
      </div>

      {isCreating && (
        <form
          onSubmit={handleCreateGroup}
          className="p-4 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800/80 shadow-sm space-y-3"
        >
          <h4 className="text-xs font-semibold text-zinc-800 dark:text-zinc-300">Create New Group</h4>
          {error && <p className="text-xs text-rose-500 dark:text-rose-400">{error}</p>}
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="e.g. web-servers, db-nodes, workstations"
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              required
              className="flex-1 px-3 py-1.5 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={isSubmitting || !newGroupName.trim()}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50 transition cursor-pointer"
            >
              {isSubmitting ? 'Creating...' : 'Save Group'}
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-xl bg-zinc-200 dark:bg-zinc-800/40 animate-pulse" />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <div className="py-8 text-center text-xs text-zinc-500">No groups configured.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {groups.map((group) => (
            <div
              key={group.name}
              className="p-4 rounded-xl bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 shadow-sm transition"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="font-semibold text-sm text-zinc-900 dark:text-white flex items-center gap-2">
                    {group.name}
                    {group.name === 'default' && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 font-mono">
                        system
                      </span>
                    )}
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 block">
                    {group.count} {group.count === 1 ? 'agent' : 'agents'} assigned
                  </span>
                </div>
                <span className="p-2 rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                </span>
              </div>
              {group.configSum && (
                <div className="mt-3 pt-2 border-t border-zinc-200 dark:border-zinc-800/60 text-[10px] font-mono text-zinc-400 dark:text-zinc-500 truncate">
                  Sum: {group.configSum}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
