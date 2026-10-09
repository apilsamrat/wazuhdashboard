'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import type { WazuhAgent } from '@/lib/wazuh/types/agents';
import type { WazuhGroup } from '@/lib/wazuh/types/groups';

interface WazuhCommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  agents: WazuhAgent[];
  groups?: WazuhGroup[];
  onSelectAgent?: (agentId: string) => void;
  onFilterGroup?: (groupName: string) => void;
  onOpenEnrollModal?: () => void;
}

export function WazuhCommandPalette({
  isOpen,
  onClose,
  agents,
  groups = [],
  onSelectAgent,
  onFilterGroup,
  onOpenEnrollModal,
}: WazuhCommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input when modal opens
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Global keydown listeners for ESC and navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const filteredAgents = useMemo(() => {
    if (!query.trim()) return agents.slice(0, 6);
    const q = query.toLowerCase().trim();
    return agents
      .filter((a) => {
        return (
          a.name.toLowerCase().includes(q) ||
          a.id.includes(q) ||
          (a.ip && a.ip.includes(q)) ||
          (a.os?.name && a.os.name.toLowerCase().includes(q))
        );
      })
      .slice(0, 10);
  }, [agents, query]);

  const filteredGroups = useMemo(() => {
    if (!query.trim()) return groups.slice(0, 4);
    const q = query.toLowerCase().trim();
    return groups.filter((g) => g.name.toLowerCase().includes(q)).slice(0, 6);
  }, [groups, query]);

  if (!isOpen) return null;

  const handleAgentClick = (agentId: string) => {
    onClose();
    if (onSelectAgent) {
      onSelectAgent(agentId);
    } else {
      router.push(`/agents/${agentId}`);
    }
  };

  const handleGroupClick = (groupName: string) => {
    onClose();
    if (onFilterGroup) {
      onFilterGroup(groupName);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-2xl rounded-xl bg-white dark:bg-[#0d1117] border border-zinc-200 dark:border-[#1c2738] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3 border-b border-zinc-200 dark:border-[#1c2738] gap-3">
          <svg className="w-4 h-4 text-[#e01e37] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search agents by ID, name, IP, OS or groups..."
            className="flex-1 bg-transparent text-sm text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
            >
              Clear
            </button>
          )}
          <kbd className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-zinc-100 dark:bg-[#131924] text-zinc-500 border border-zinc-200 dark:border-[#1c2738]">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="max-h-[380px] overflow-y-auto p-2 space-y-4">
          
          {/* Agents Section */}
          <div>
            <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
              Agents ({filteredAgents.length})
            </div>
            {filteredAgents.length === 0 ? (
              <div className="px-3 py-2 text-xs text-zinc-400 italic font-mono">No matching agents</div>
            ) : (
              <div className="space-y-0.5">
                {filteredAgents.map((agent) => (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => handleAgentClick(agent.id)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-left hover:bg-zinc-100 dark:hover:bg-[#131924] transition cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-[#1c2738] text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-[#1c2738]">
                        {agent.id}
                      </span>
                      <span className="text-xs font-medium text-zinc-900 dark:text-zinc-100 group-hover:text-[#e01e37] transition">
                        {agent.name}
                      </span>
                      {agent.ip && (
                        <span className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500">
                          {agent.ip}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-zinc-400 dark:text-zinc-500 hidden sm:inline">
                        {agent.os?.name || 'OSSEC'}
                      </span>
                      <span
                        className={`h-2 w-2 rounded-full ${
                          agent.status.toLowerCase() === 'active'
                            ? 'bg-emerald-500'
                            : 'bg-rose-500'
                        }`}
                      />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Groups Section */}
          {filteredGroups.length > 0 && (
            <div>
              <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                Configuration Groups ({filteredGroups.length})
              </div>
              <div className="space-y-0.5">
                {filteredGroups.map((g) => (
                  <button
                    key={g.name}
                    type="button"
                    onClick={() => handleGroupClick(g.name)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-left hover:bg-zinc-100 dark:hover:bg-[#131924] transition cursor-pointer group"
                  >
                    <div className="flex items-center gap-2">
                      <svg className="w-3.5 h-3.5 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2" />
                      </svg>
                      <span className="font-mono text-xs text-zinc-800 dark:text-zinc-200 group-hover:text-[#e01e37] transition">
                        {g.name}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-zinc-400">
                      {g.count ?? 0} members
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quick Actions */}
          {onOpenEnrollModal && (
            <div className="border-t border-zinc-200 dark:border-[#1c2738] pt-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenEnrollModal();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#e01e37] hover:bg-[#e01e37]/10 transition cursor-pointer"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                </svg>
                Enroll New Wazuh Agent
              </button>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="px-4 py-2 border-t border-zinc-200 dark:border-[#1c2738] bg-zinc-50 dark:bg-[#07090e] flex items-center justify-between text-[11px] text-zinc-400 font-mono">
          <span>Search query: {query || 'Recent agents'}</span>
          <span>Press ESC to dismiss</span>
        </div>
      </div>
    </div>
  );
}
