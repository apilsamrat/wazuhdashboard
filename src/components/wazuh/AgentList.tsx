'use client';

import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import type { WazuhAgent } from '@/lib/wazuh/types/agents';
import type { WazuhGroup } from '@/lib/wazuh/types/groups';
import { AgentStatusBadge } from './AgentStatusBadge';
import { AddAgentModal } from './AddAgentModal';
import { GroupsList } from './GroupsList';
import { MOCK_WAZUH_AGENTS, MOCK_WAZUH_GROUPS } from '@/lib/wazuh/mockData';

interface ApiResponse {
  success: boolean;
  data?: {
    agents: WazuhAgent[];
    total: number;
  };
  error?: {
    message: string;
    code: string;
    status: number;
  };
}

interface GroupsApiResponse {
  success: boolean;
  data?: {
    groups: WazuhGroup[];
    total: number;
  };
}

export type FilterChip = 'all' | 'active' | 'disconnected' | 'windows' | 'linux' | 'macos';

export interface AgentListProps {
  onStatsChange?: (stats: {
    total: number;
    active: number;
    disconnected: number;
    apiStatus: 'checking' | 'connected' | 'error';
    latencyMs?: number | null;
  }) => void;
  filterShortcut?: string | null;
  isMock?: boolean;
}

export function AgentList({ onStatsChange, filterShortcut, isMock = false }: AgentListProps) {
  const router = useRouter();

  // Navigation tab: 'agents' vs 'groups'
  const [activeTab, setActiveTab] = useState<'agents' | 'groups'>('agents');

  // Real data state
  const [agents, setAgents] = useState<WazuhAgent[]>([]);
  const [groups, setGroups] = useState<WazuhGroup[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingGroups, setIsLoadingGroups] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [activeChip, setActiveChip] = useState<FilterChip>('all');

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  // Interactive UI state
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [restartingId, setRestartingId] = useState<string | null>(null);
  const [restartMessage, setRestartMessage] = useState<{ id: string; text: string; isError?: boolean } | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Apply external filter shortcut if provided
  useEffect(() => {
    if (filterShortcut) {
      if (['all', 'active', 'disconnected', 'windows', 'linux', 'macos'].includes(filterShortcut)) {
        setActiveChip(filterShortcut as FilterChip);
      }
    }
  }, [filterShortcut]);

  // Fetch agents with latency tracking
  const fetchAgentsData = useCallback(async () => {
    const startTime = performance.now();
    const response = await fetch('/api/wazuh/agents');
    const latency = Math.round(performance.now() - startTime);
    const data: ApiResponse = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error?.message || 'Failed to load agents from Wazuh Manager.');
    }

    return {
      agents: data.data?.agents || [],
      latency,
    };
  }, []);

  // Fetch groups
  const fetchGroupsData = useCallback(async () => {
    const res = await fetch('/api/wazuh/groups');
    const data: GroupsApiResponse = await res.json();
    if (!res.ok || !data.success) {
      return [];
    }
    return data.data?.groups || [];
  }, []);

  // Initial load
  useEffect(() => {
    let cancelled = false;

    if (isMock) {
      setError(null);
      setIsLoading(false);
      setIsLoadingGroups(false);
      setAgents(MOCK_WAZUH_AGENTS);
      setGroups(MOCK_WAZUH_GROUPS);
      setLastRefreshed(new Date());

      const activeCount = MOCK_WAZUH_AGENTS.filter((a) => a.status.toLowerCase() === 'active').length;
      const disconnCount = MOCK_WAZUH_AGENTS.filter((a) => a.status.toLowerCase() === 'disconnected').length;

      if (onStatsChange) {
        onStatsChange({
          total: MOCK_WAZUH_AGENTS.length,
          active: activeCount,
          disconnected: disconnCount,
          apiStatus: 'connected',
          latencyMs: 8,
        });
      }
      return;
    }

    if (onStatsChange) {
      onStatsChange({
        total: 0,
        active: 0,
        disconnected: 0,
        apiStatus: 'checking',
      });
    }

    Promise.all([fetchAgentsData(), fetchGroupsData()])
      .then(([{ agents: agentList, latency }, groupList]) => {
        if (!cancelled) {
          setAgents(agentList);
          setGroups(groupList);
          setLastRefreshed(new Date());

          const activeCount = agentList.filter((a) => a.status.toLowerCase() === 'active').length;
          const disconnCount = agentList.filter((a) => a.status.toLowerCase() === 'disconnected').length;

          if (onStatsChange) {
            onStatsChange({
              total: agentList.length,
              active: activeCount,
              disconnected: disconnCount,
              apiStatus: 'connected',
              latencyMs: latency,
            });
          }
        }
      })
      .catch((err) => {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : 'Wazuh API unreachable.';
          setError(msg);
          if (onStatsChange) {
            onStatsChange({
              total: 0,
              active: 0,
              disconnected: 0,
              apiStatus: 'error',
            });
          }
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
          setIsLoadingGroups(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [fetchAgentsData, fetchGroupsData, onStatsChange, isMock]);

  // Manual refresh
  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    setError(null);

    if (isMock) {
      setTimeout(() => {
        setAgents(MOCK_WAZUH_AGENTS);
        setGroups(MOCK_WAZUH_GROUPS);
        setLastRefreshed(new Date());
        setIsRefreshing(false);
      }, 350);
      return;
    }

    try {
      const [{ agents: agentList, latency }, groupList] = await Promise.all([
        fetchAgentsData(),
        fetchGroupsData(),
      ]);

      setAgents(agentList);
      setGroups(groupList);
      setLastRefreshed(new Date());

      const activeCount = agentList.filter((a) => a.status.toLowerCase() === 'active').length;
      const disconnCount = agentList.filter((a) => a.status.toLowerCase() === 'disconnected').length;

      if (onStatsChange) {
        onStatsChange({
          total: agentList.length,
          active: activeCount,
          disconnected: disconnCount,
          apiStatus: 'connected',
          latencyMs: latency,
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Wazuh API refresh failed.';
      setError(msg);
      if (onStatsChange) {
        onStatsChange({
          total: agents.length,
          active: agents.filter((a) => a.status.toLowerCase() === 'active').length,
          disconnected: agents.filter((a) => a.status.toLowerCase() === 'disconnected').length,
          apiStatus: 'error',
        });
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  // Copy agent ID to clipboard
  const handleCopyId = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  // Verified backend operation: Restart Agent
  const handleRestartAgent = async (e: React.MouseEvent, agent: WazuhAgent) => {
    e.stopPropagation();
    if (agent.id === '000') {
      alert('Cannot restart the Wazuh Manager daemon via agent restart.');
      return;
    }

    const confirmRestart = window.confirm(`Send restart command to Agent ${agent.name} (#${agent.id})?`);
    if (!confirmRestart) return;

    setRestartingId(agent.id);
    setRestartMessage(null);

    if (isMock) {
      setTimeout(() => {
        setRestartingId(null);
        setRestartMessage({ id: agent.id, text: 'Restart signal delivered (Demo)' });
        setTimeout(() => setRestartMessage(null), 4000);
      }, 500);
      return;
    }

    try {
      const res = await fetch(`/api/wazuh/agents/${agent.id}/restart`, {
        method: 'POST',
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error?.message || 'Restart command rejected.');
      }

      setRestartMessage({ id: agent.id, text: 'Restart signal delivered' });
      setTimeout(() => setRestartMessage(null), 4000);
    } catch (err) {
      setRestartMessage({
        id: agent.id,
        text: err instanceof Error ? err.message : 'Restart failed',
        isError: true,
      });
      setTimeout(() => setRestartMessage(null), 4000);
    } finally {
      setRestartingId(null);
    }
  };

  // Filtered agents calculation
  const filteredAgents = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();

    return agents.filter((agent) => {
      // 1. Text Search matching
      const matchesSearch =
        q === '' ||
        agent.name.toLowerCase().includes(q) ||
        agent.id.includes(q) ||
        (agent.ip && agent.ip.toLowerCase().includes(q)) ||
        (agent.os?.name && agent.os.name.toLowerCase().includes(q)) ||
        (agent.os?.platform && agent.os.platform.toLowerCase().includes(q));

      if (!matchesSearch) return false;

      // 2. Chip Filter matching
      if (activeChip === 'all') return true;
      if (activeChip === 'active') return agent.status.toLowerCase() === 'active';
      if (activeChip === 'disconnected') return agent.status.toLowerCase() === 'disconnected';

      const osStr = `${agent.os?.name || ''} ${agent.os?.platform || ''}`.toLowerCase();
      if (activeChip === 'windows') return osStr.includes('windows');
      if (activeChip === 'linux') return osStr.includes('linux') || osStr.includes('ubuntu') || osStr.includes('debian') || osStr.includes('centos') || osStr.includes('rhel');
      if (activeChip === 'macos') return osStr.includes('darwin') || osStr.includes('mac') || osStr.includes('osx');

      return true;
    });
  }, [agents, searchQuery, activeChip]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredAgents.length / pageSize));
  const paginatedAgents = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredAgents.slice(start, start + pageSize);
  }, [filteredAgents, currentPage, pageSize]);

  // Reset page to 1 when search or filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, activeChip]);

  // Metrics computation from real data
  const stats = useMemo(() => {
    const total = agents.length;
    const active = agents.filter((a) => a.status.toLowerCase() === 'active').length;
    const disconnected = agents.filter((a) => a.status.toLowerCase() === 'disconnected').length;
    return { total, active, disconnected, groupCount: groups.length };
  }, [agents, groups]);

  const formatLastKeepAlive = (dateStr?: string) => {
    if (!dateStr) return 'Never';
    if (dateStr === '9999-12-31T23:59:59+00:00') return 'Active (Manager)';
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return dateStr;
      return date.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="w-full space-y-5">
      
      {/* 1. High Density SOC KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Total Agents */}
        <div
          onClick={() => setActiveChip('all')}
          className={`p-3.5 rounded-lg bg-white dark:bg-[#0d1117] border transition cursor-pointer ${
            activeChip === 'all'
              ? 'border-[#e01e37] shadow-sm shadow-[#e01e37]/15'
              : 'border-zinc-200 dark:border-[#1c2738] hover:border-zinc-300 dark:hover:border-[#2a3a52]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Total Agents
            </span>
            <span className="text-[10px] font-mono text-zinc-400">AGENTS</span>
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-bold tracking-tight text-zinc-900 dark:text-white tabular-nums">
              {isLoading ? '...' : stats.total}
            </span>
            <span className="text-[10px] text-zinc-500 font-mono">registered</span>
          </div>
        </div>

        {/* Active Agents */}
        <div
          onClick={() => setActiveChip('active')}
          className={`p-3.5 rounded-lg bg-white dark:bg-[#0d1117] border transition cursor-pointer ${
            activeChip === 'active'
              ? 'border-emerald-500 shadow-sm shadow-emerald-500/15'
              : 'border-zinc-200 dark:border-[#1c2738] hover:border-zinc-300 dark:hover:border-[#2a3a52]'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Active Agents
              </span>
            </div>
            <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">ONLINE</span>
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums">
              {isLoading ? '...' : stats.active}
            </span>
            <span className="text-[10px] text-zinc-500 font-mono">
              {stats.total > 0 ? `${Math.round((stats.active / stats.total) * 100)}%` : '0%'}
            </span>
          </div>
        </div>

        {/* Disconnected Agents */}
        <div
          onClick={() => setActiveChip('disconnected')}
          className={`p-3.5 rounded-lg bg-white dark:bg-[#0d1117] border transition cursor-pointer ${
            activeChip === 'disconnected'
              ? 'border-rose-500 shadow-sm shadow-rose-500/15'
              : 'border-zinc-200 dark:border-[#1c2738] hover:border-zinc-300 dark:hover:border-[#2a3a52]'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Disconnected
              </span>
            </div>
            <span className="text-[10px] font-mono text-rose-600 dark:text-rose-400">ALERT</span>
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-bold tracking-tight text-rose-600 dark:text-rose-400 tabular-nums">
              {isLoading ? '...' : stats.disconnected}
            </span>
            <span className="text-[10px] text-zinc-500 font-mono">unreachable</span>
          </div>
        </div>

        {/* Configuration Groups */}
        <div
          onClick={() => setActiveTab('groups')}
          className={`p-3.5 rounded-lg bg-white dark:bg-[#0d1117] border transition cursor-pointer ${
            activeTab === 'groups'
              ? 'border-sky-500 shadow-sm shadow-sky-500/15'
              : 'border-zinc-200 dark:border-[#1c2738] hover:border-zinc-300 dark:hover:border-[#2a3a52]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Config Groups
            </span>
            <span className="text-[10px] font-mono text-sky-500">POLICY</span>
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-bold tracking-tight text-zinc-900 dark:text-white tabular-nums">
              {isLoadingGroups ? '...' : stats.groupCount}
            </span>
            <span className="text-[10px] text-zinc-500 font-mono">assigned</span>
          </div>
        </div>
      </div>

      {/* 2. Top Navigation Tabs: All Agents vs Groups */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-b border-zinc-200 dark:border-[#1c2738] pb-3">
        <div className="flex items-center gap-1 bg-zinc-100 dark:bg-[#0d1117] p-1 rounded-lg border border-zinc-200 dark:border-[#1c2738]">
          <button
            type="button"
            onClick={() => setActiveTab('agents')}
            className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md transition cursor-pointer ${
              activeTab === 'agents'
                ? 'bg-white dark:bg-[#131924] text-zinc-900 dark:text-white shadow-xs'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            All Agents ({agents.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('groups')}
            className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md transition cursor-pointer ${
              activeTab === 'groups'
                ? 'bg-white dark:bg-[#131924] text-zinc-900 dark:text-white shadow-xs'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            Groups ({groups.length})
          </button>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          {lastRefreshed && (
            <span className="text-[11px] font-mono text-zinc-500 hidden md:inline">
              Synced {lastRefreshed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}
            </span>
          )}

          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#e01e37] hover:bg-[#c1121f] text-white shadow-xs transition cursor-pointer"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
            </svg>
            Enroll Agent
          </button>

          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={isLoading || isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono rounded-md bg-white hover:bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-[#0d1117] dark:hover:bg-[#131924] dark:text-zinc-300 dark:border-[#1c2738] transition cursor-pointer disabled:opacity-50"
          >
            <svg
              className={`w-3.5 h-3.5 ${isLoading || isRefreshing ? 'animate-spin text-[#e01e37]' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>
      </div>

      {/* 3. Main View Switch */}
      {activeTab === 'groups' ? (
        <GroupsList
          groups={groups}
          isLoading={isLoadingGroups}
          onRefresh={fetchGroupsData}
        />
      ) : (
        /* Agents View */
        <div className="space-y-3">
          
          {/* Controls: Filter Chips & Live Search */}
          <div className="p-3 rounded-lg bg-white dark:bg-[#0d1117] border border-zinc-200 dark:border-[#1c2738] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            
            {/* Filter Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
              <span className="text-[10px] font-mono uppercase text-zinc-400 mr-1 hidden sm:inline">Filters:</span>
              {(['all', 'active', 'disconnected', 'windows', 'linux', 'macos'] as FilterChip[]).map((chip) => {
                const isActive = activeChip === chip;
                const label = chip === 'macos' ? 'macOS' : chip.charAt(0).toUpperCase() + chip.slice(1);
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setActiveChip(chip)}
                    className={`px-2.5 py-1 rounded text-xs font-mono font-medium transition cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-[#e01e37] text-white shadow-xs'
                        : 'bg-zinc-100 dark:bg-[#131924] text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white border border-transparent hover:border-zinc-300 dark:hover:border-[#2a3a52]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Live Search Input */}
            <div className="relative w-full md:w-80">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-400">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input
                type="text"
                placeholder="Search name, ID, IP, or OS..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-7 py-1.5 text-xs font-mono bg-zinc-50 dark:bg-[#07090e] border border-zinc-200 dark:border-[#1c2738] rounded-md text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-[#e01e37] transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-xs text-zinc-400 hover:text-zinc-700 dark:hover:text-white cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3 text-xs font-mono">
              <div className="flex items-center gap-2.5">
                <span className="h-2 w-2 rounded-full bg-rose-500 shrink-0" />
                <span>
                  <strong>Wazuh API Error:</strong> {error}
                </span>
              </div>
              <button
                type="button"
                onClick={handleManualRefresh}
                disabled={isLoading || isRefreshing}
                className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white font-mono text-[11px] transition shrink-0 cursor-pointer disabled:opacity-50"
              >
                Retry Connection
              </button>
            </div>
          )}

          {/* High Density Agents Table */}
          <div className="rounded-lg border border-zinc-200 dark:border-[#1c2738] bg-white dark:bg-[#0d1117] overflow-hidden">
            {isLoading && agents.length === 0 ? (
              <div className="p-6 space-y-3">
                <div className="h-4 w-40 bg-zinc-200 dark:bg-[#1c2738] rounded animate-pulse" />
                <div className="space-y-2 pt-2">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="h-10 w-full bg-zinc-100 dark:bg-[#131924] rounded animate-pulse" />
                  ))}
                </div>
              </div>
            ) : filteredAgents.length === 0 ? (
              <div className="py-14 px-4 text-center">
                <div className="inline-flex p-3 rounded-full bg-zinc-100 dark:bg-[#131924] text-zinc-400 mb-2">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <h3 className="text-xs font-mono font-semibold text-zinc-900 dark:text-white uppercase">
                  No matching agents
                </h3>
                <p className="mt-1 text-[11px] font-mono text-zinc-500 max-w-sm mx-auto">
                  {searchQuery || activeChip !== 'all'
                    ? 'No registered agents match the current filter criteria.'
                    : 'No agents registered on this Wazuh Manager.'}
                </p>
                <div className="mt-3 flex items-center justify-center gap-2">
                  {(searchQuery || activeChip !== 'all') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setActiveChip('all');
                      }}
                      className="px-2.5 py-1 text-[11px] font-mono text-[#e01e37] hover:underline cursor-pointer"
                    >
                      Clear filters
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(true)}
                    className="px-3 py-1 text-[11px] font-mono bg-[#e01e37] text-white rounded cursor-pointer"
                  >
                    + Enroll Agent
                  </button>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-200 dark:border-[#1c2738] bg-zinc-50 dark:bg-[#07090e] text-[10px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      <th className="py-2.5 px-3">Agent ID</th>
                      <th className="py-2.5 px-3">Name</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">IP Address</th>
                      <th className="py-2.5 px-3">Operating System</th>
                      <th className="py-2.5 px-3">Version</th>
                      <th className="py-2.5 px-3">Last Keepalive</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 dark:divide-[#1c2738] text-xs">
                    {paginatedAgents.map((agent) => (
                      <tr
                        key={agent.id}
                        onClick={() => router.push(`/agents/${agent.id}`)}
                        className="hover:bg-zinc-50 dark:hover:bg-[#131924]/80 transition group cursor-pointer"
                      >
                        {/* Agent ID with Copy Action */}
                        <td className="py-2 px-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-[#131924] text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-[#1c2738] font-bold">
                              {agent.id}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => handleCopyId(e, agent.id)}
                              title="Copy Agent ID"
                              className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition opacity-0 group-hover:opacity-100 p-0.5 cursor-pointer"
                            >
                              {copiedId === agent.id ? (
                                <span className="text-[10px] font-mono text-emerald-500">Copied!</span>
                              ) : (
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                </svg>
                              )}
                            </button>
                          </div>
                        </td>

                        {/* Name & Node */}
                        <td className="py-2 px-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-zinc-900 dark:text-zinc-100 group-hover:text-[#e01e37] transition">
                              {agent.name}
                            </span>
                            {agent.id === '000' && (
                              <span className="px-1 py-0.2 rounded text-[9px] font-mono font-medium uppercase bg-[#e01e37]/15 text-[#e01e37] border border-[#e01e37]/30">
                                Manager
                              </span>
                            )}
                          </div>
                          {agent.node_name && (
                            <div className="text-[10px] font-mono text-zinc-400">
                              Node: {agent.node_name}
                            </div>
                          )}
                        </td>

                        {/* Status Badge */}
                        <td className="py-2 px-3 whitespace-nowrap">
                          <AgentStatusBadge status={agent.status} />
                        </td>

                        {/* IP Address */}
                        <td className="py-2 px-3 whitespace-nowrap font-mono text-xs text-zinc-600 dark:text-zinc-300">
                          <div>{agent.ip || 'Unknown'}</div>
                          {agent.registerIP && agent.registerIP !== agent.ip && (
                            <div className="text-[10px] text-zinc-400">Reg: {agent.registerIP}</div>
                          )}
                        </td>

                        {/* Operating System */}
                        <td className="py-2 px-3 whitespace-nowrap text-xs text-zinc-600 dark:text-zinc-300">
                          <div className="font-medium text-zinc-800 dark:text-zinc-200">
                            {agent.os?.name || 'Unknown OS'}
                          </div>
                          <div className="text-[10px] font-mono text-zinc-400 flex items-center gap-1">
                            <span>{agent.os?.version || ''}</span>
                            {agent.os?.arch && (
                              <span className="px-1 py-0.2 rounded bg-zinc-100 dark:bg-[#131924] text-[9px] text-zinc-500 font-mono">
                                {agent.os.arch}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Wazuh Version */}
                        <td className="py-2 px-3 whitespace-nowrap font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                          {agent.version || '—'}
                        </td>

                        {/* Last Keepalive */}
                        <td className="py-2 px-3 whitespace-nowrap font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                          {formatLastKeepAlive(agent.lastKeepAlive)}
                        </td>

                        {/* Actions */}
                        <td className="py-2 px-3 whitespace-nowrap text-right">
                          <div className="inline-flex items-center gap-1">
                            {/* Inline restart feedback if active */}
                            {restartMessage && restartMessage.id === agent.id && (
                              <span
                                className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                                  restartMessage.isError
                                    ? 'bg-rose-500/20 text-rose-400'
                                    : 'bg-emerald-500/20 text-emerald-400'
                                }`}
                              >
                                {restartMessage.text}
                              </span>
                            )}

                            {/* Restart Agent Button (Verified backend operation) */}
                            {agent.id !== '000' && agent.status.toLowerCase() === 'active' && (
                              <button
                                type="button"
                                onClick={(e) => handleRestartAgent(e, agent)}
                                disabled={restartingId === agent.id}
                                title="Restart Agent Daemon"
                                className="px-2 py-1 rounded text-[10px] font-mono text-zinc-500 hover:text-amber-500 dark:hover:text-amber-400 hover:bg-zinc-100 dark:hover:bg-[#131924] transition cursor-pointer disabled:opacity-50"
                              >
                                {restartingId === agent.id ? (
                                  <svg className="w-3 h-3 animate-spin text-amber-500" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                                  </svg>
                                ) : (
                                  'Restart'
                                )}
                              </button>
                            )}

                            {/* View Details */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                router.push(`/agents/${agent.id}`);
                              }}
                              className="px-2 py-1 rounded text-[10px] font-mono font-semibold text-[#e01e37] hover:bg-[#e01e37]/10 transition cursor-pointer"
                            >
                              Inspect →
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination & Telemetry Footer */}
            {filteredAgents.length > 0 && (
              <div className="px-3 py-2 border-t border-zinc-200 dark:border-[#1c2738] bg-zinc-50 dark:bg-[#07090e] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-mono text-zinc-500">
                <div>
                  Showing {Math.min(filteredAgents.length, (currentPage - 1) * pageSize + 1)}–{Math.min(filteredAgents.length, currentPage * pageSize)} of {filteredAgents.length} agents
                  {filteredAgents.length < agents.length && ` (filtered from ${agents.length})`}
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <span>Rows:</span>
                    <select
                      value={pageSize}
                      onChange={(e) => {
                        setPageSize(Number(e.target.value));
                        setCurrentPage(1);
                      }}
                      className="bg-zinc-100 dark:bg-[#0d1117] border border-zinc-200 dark:border-[#1c2738] rounded px-1.5 py-0.5 text-xs text-zinc-800 dark:text-zinc-200 focus:outline-none"
                    >
                      <option value={10}>10</option>
                      <option value={15}>15</option>
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={currentPage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-[#0d1117] border border-zinc-200 dark:border-[#1c2738] disabled:opacity-40 hover:bg-zinc-200 dark:hover:bg-[#131924] transition cursor-pointer"
                    >
                      ‹ Prev
                    </button>
                    <span className="px-1.5 text-zinc-700 dark:text-zinc-300">
                      {currentPage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={currentPage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-[#0d1117] border border-zinc-200 dark:border-[#1c2738] disabled:opacity-40 hover:bg-zinc-200 dark:hover:bg-[#131924] transition cursor-pointer"
                    >
                      Next ›
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Enroll Agent Modal */}
      <AddAgentModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAgentCreated={() => handleManualRefresh()}
        groups={groups}
      />
    </div>
  );
}
