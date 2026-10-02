'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { WazuhAgent } from '@/lib/wazuh/types/agents';
import type { WazuhGroup } from '@/lib/wazuh/types/groups';
import { AgentStatusBadge } from './AgentStatusBadge';
import { AddAgentModal } from './AddAgentModal';
import { GroupsList } from './GroupsList';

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

export function AgentList() {
  const [activeTab, setActiveTab] = useState<'agents' | 'groups'>('agents');
  const [agents, setAgents] = useState<WazuhAgent[]>([]);
  const [groups, setGroups] = useState<WazuhGroup[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingGroups, setIsLoadingGroups] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Router
  const router = useRouter();

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const fetchAgentsData = async () => {
    console.log('[AgentList] → Fetching /api/wazuh/agents');
    const response = await fetch('/api/wazuh/agents');
    const data: ApiResponse = await response.json();

    if (!response.ok || !data.success) {
      console.error('[AgentList] ✗ /api/wazuh/agents error:', data);
      throw new Error(data.error?.message || 'Failed to load agents from Wazuh.');
    }

    console.log(`[AgentList] ✓ Loaded ${data.data?.agents.length ?? 0} agents from backend`);
    return data.data?.agents || [];
  };

  const fetchGroupsData = async () => {
    console.log('[AgentList] → Fetching /api/wazuh/groups');
    const res = await fetch('/api/wazuh/groups');
    const data: GroupsApiResponse = await res.json();
    if (!res.ok || !data.success) {
      console.warn('[AgentList] ⚠ /api/wazuh/groups warning:', data);
      return [];
    }
    console.log(`[AgentList] ✓ Loaded ${data.data?.groups.length ?? 0} groups from backend`);
    return data.data?.groups || [];
  };

  useEffect(() => {
    let cancelled = false;

    console.log('[AgentList] Initializing dashboard data fetch...');
    Promise.all([fetchAgentsData(), fetchGroupsData()])
      .then(([agentList, groupList]) => {
        if (!cancelled) {
          console.log(`[AgentList] ✓ Initial fetch successful: ${agentList.length} agents, ${groupList.length} groups`);
          setAgents(agentList);
          setGroups(groupList);
          setLastRefreshed(new Date());
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.error('[AgentList] ✗ Initial fetch failed:', err);
          setError(
            err instanceof Error ? err.message : 'An unexpected error occurred while fetching agents.'
          );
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
  }, []);

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    setError(null);
    console.log('[AgentList] → User requested manual refresh');

    try {
      const [agentList, groupList] = await Promise.all([fetchAgentsData(), fetchGroupsData()]);
      console.log(`[AgentList] ✓ Manual refresh successful: ${agentList.length} agents, ${groupList.length} groups`);
      setAgents(agentList);
      setGroups(groupList);
      setLastRefreshed(new Date());
    } catch (err) {
      console.error('[AgentList] ✗ Manual refresh failed:', err);
      setError(
        err instanceof Error ? err.message : 'An unexpected error occurred while fetching agents.'
      );
    } finally {
      setIsRefreshing(false);
    }
  };

  const filteredAgents = useMemo(() => {
    return agents.filter((agent) => {
      const matchesSearch =
        searchQuery === '' ||
        agent.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        agent.id.includes(searchQuery) ||
        (agent.ip && agent.ip.includes(searchQuery)) ||
        (agent.os?.name && agent.os.name.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesStatus =
        statusFilter === 'all' || agent.status.toLowerCase() === statusFilter.toLowerCase();

      return matchesSearch && matchesStatus;
    });
  }, [agents, searchQuery, statusFilter]);

  const stats = useMemo(() => {
    const total = agents.length;
    const active = agents.filter((a) => a.status.toLowerCase() === 'active').length;
    const disconnected = agents.filter((a) => a.status.toLowerCase() === 'disconnected').length;
    const synced = agents.filter((a) => a.group_config_status?.toLowerCase() === 'synced').length;
    return { total, active, disconnected, synced };
  }, [agents]);

  const formatLastKeepAlive = (dateStr?: string) => {
    if (!dateStr) return 'N/A';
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
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* Top Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 backdrop-blur-xl shadow-sm dark:shadow-lg hover:border-zinc-300 dark:hover:border-zinc-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Total Agents</span>
            <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
            {isLoading ? '...' : stats.total}
          </p>
          <p className="mt-1 text-xs text-zinc-500">Registered on Wazuh Manager</p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 backdrop-blur-xl shadow-sm dark:shadow-lg hover:border-zinc-300 dark:hover:border-zinc-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Active Agents</span>
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
            {isLoading ? '...' : stats.active}
          </p>
          <p className="mt-1 text-xs text-zinc-500">Actively sending heartbeats</p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 backdrop-blur-xl shadow-sm dark:shadow-lg hover:border-zinc-300 dark:hover:border-zinc-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Disconnected</span>
            <span className="p-2 rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
              </svg>
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-rose-600 dark:text-rose-400">
            {isLoading ? '...' : stats.disconnected}
          </p>
          <p className="mt-1 text-xs text-zinc-500">Unreachable or stopped</p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 backdrop-blur-xl shadow-sm dark:shadow-lg hover:border-zinc-300 dark:hover:border-zinc-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Config Groups</span>
            <span className="p-2 rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-sky-600 dark:text-sky-400">
            {isLoadingGroups ? '...' : groups.length}
          </p>
          <p className="mt-1 text-xs text-zinc-500">Configured policy groups</p>
        </div>
      </div>

      {/* Tabs navigation: Endpoints vs Groups */}
      <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800/80 pb-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('agents')}
            className={`px-4 py-2 text-sm font-semibold rounded-xl transition cursor-pointer ${activeTab === 'agents'
              ? 'bg-zinc-900 text-white dark:bg-zinc-800 dark:text-white shadow-sm'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-900/60'
              }`}
          >
            All Endpoints ({agents.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('groups')}
            className={`px-4 py-2 text-sm font-semibold rounded-xl transition cursor-pointer ${activeTab === 'groups'
              ? 'bg-zinc-900 text-white dark:bg-zinc-800 dark:text-white shadow-sm'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-900/60'
              }`}
          >
            Groups ({groups.length})
          </button>
        </div>

        <div className="flex items-center gap-3">
          {lastRefreshed && (
            <span className="text-xs text-zinc-500 hidden sm:inline">
              Updated {lastRefreshed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          )}

          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/20 active:scale-95 transition cursor-pointer"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
            </svg>
            Enroll Agent
          </button>

          <button
            type="button"
            onClick={() => handleManualRefresh()}
            disabled={isLoading || isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl bg-white hover:bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-200 dark:border-transparent active:scale-95 disabled:opacity-50 transition cursor-pointer shadow-sm"
          >
            <svg
              className={`w-3.5 h-3.5 ${isLoading || isRefreshing ? 'animate-spin' : ''}`}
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

      {/* View Content: Groups Tab */}
      {activeTab === 'groups' ? (
        <GroupsList
          groups={groups}
          isLoading={isLoadingGroups}
          onRefresh={fetchGroupsData}
        />
      ) : (
        /* Endpoints Tab */
        <div className="space-y-4">
          {/* Control Bar: Search & Status Filter */}
          <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800/80 shadow-sm backdrop-blur-md flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <div className="flex flex-1 items-center gap-3">
              <div className="relative flex-1 max-w-md">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <input
                  type="text"
                  placeholder="Search by name, ID, IP, or OS..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 text-sm bg-zinc-50 dark:bg-zinc-950/80 border border-zinc-300 dark:border-zinc-700/80 rounded-xl text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-xs text-zinc-400 hover:text-zinc-700 dark:hover:text-white cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filter agents by status"
                  className="px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-950/80 border border-zinc-300 dark:border-zinc-700/80 rounded-xl text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition cursor-pointer"
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active Only</option>
                  <option value="disconnected">Disconnected</option>
                  <option value="pending">Pending</option>
                  <option value="never_connected">Never Connected</option>
                </select>
              </div>
            </div>
          </div>

          {/* Error State */}
          {error && (
            <div className="p-5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 backdrop-blur-md text-rose-900 dark:text-rose-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="p-2 rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400 mt-0.5">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </span>
                <div>
                  <h4 className="text-sm font-semibold text-rose-800 dark:text-rose-300">Wazuh API Error</h4>
                  <p className="text-xs text-rose-700 dark:text-rose-200/80 mt-1">{error}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleManualRefresh()}
                disabled={isLoading || isRefreshing}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-500 text-white transition self-end sm:self-auto cursor-pointer disabled:opacity-50"
              >
                Retry Connection
              </button>
            </div>
          )}

          {/* Main Agent List Table */}
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/40 backdrop-blur-xl overflow-hidden shadow-sm dark:shadow-2xl">
            {isLoading && agents.length === 0 ? (
              <div className="p-6 space-y-4">
                <div className="h-6 w-48 bg-zinc-200 dark:bg-zinc-800/70 rounded-md animate-pulse" />
                <div className="space-y-3 pt-2">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-16 w-full bg-zinc-100 dark:bg-zinc-800/40 rounded-xl animate-pulse" />
                  ))}
                </div>
              </div>
            ) : filteredAgents.length === 0 ? (
              <div className="py-16 px-6 text-center">
                <div className="inline-flex p-4 rounded-full bg-zinc-100 dark:bg-zinc-800/50 text-zinc-400 dark:text-zinc-500 mb-3">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <h3 className="text-base font-semibold text-zinc-900 dark:text-white">No agents found</h3>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto">
                  {searchQuery || statusFilter !== 'all'
                    ? 'No registered agents match your current search query or status filter.'
                    : 'There are currently no agents registered on this Wazuh Manager.'}
                </p>
                <div className="mt-4 flex items-center justify-center gap-3">
                  {(searchQuery || statusFilter !== 'all') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setStatusFilter('all');
                      }}
                      className="px-3.5 py-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition cursor-pointer"
                    >
                      Reset filters
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(true)}
                    className="px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition cursor-pointer"
                  >
                    + Enroll New Agent
                  </button>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/60 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      <th className="py-3.5 px-4">Agent</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4">IP Address</th>
                      <th className="py-3.5 px-4">Operating System</th>
                      <th className="py-3.5 px-4">Version</th>
                      <th className="py-3.5 px-4">Group Config</th>
                      <th className="py-3.5 px-4">Last Keepalive</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/60 text-sm">
                    {filteredAgents.map((agent) => (
                      <tr
                        key={agent.id}
                        onClick={() => router.push(`/agents/${agent.id}`)}
                        className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition group cursor-pointer"
                      >
                        {/* Agent ID & Name */}
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-xs px-2 py-1 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700/60 font-medium">
                              {agent.id}
                            </span>
                            <div>
                              <div className="font-semibold text-zinc-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition flex items-center gap-2">
                                {agent.name}
                                {agent.id === '000' && (
                                  <span className="px-1.5 py-0.2 rounded text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/20 dark:text-indigo-300 dark:border-transparent font-normal">
                                    Manager
                                  </span>
                                )}
                              </div>
                              {agent.node_name && (
                                <div className="text-[11px] text-zinc-500">
                                  Node: {agent.node_name}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Status Badge */}
                        <td className="py-4 px-4">
                          <AgentStatusBadge status={agent.status} />
                        </td>

                        {/* IP Address */}
                        <td className="py-4 px-4 font-mono text-xs text-zinc-600 dark:text-zinc-300">
                          <div>{agent.ip || 'Unknown'}</div>
                          {agent.registerIP && agent.registerIP !== agent.ip && (
                            <div className="text-[10px] text-zinc-400 dark:text-zinc-500">Reg: {agent.registerIP}</div>
                          )}
                        </td>

                        {/* Operating System */}
                        <td className="py-4 px-4 text-xs text-zinc-600 dark:text-zinc-300">
                          <div className="font-medium text-zinc-800 dark:text-zinc-200">
                            {agent.os?.name || 'Unknown OS'}
                          </div>
                          <div className="text-[11px] text-zinc-400 dark:text-zinc-500 flex items-center gap-1.5">
                            <span>{agent.os?.version || ''}</span>
                            {agent.os?.arch && (
                              <span className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-[10px] text-zinc-600 dark:text-zinc-400 font-mono">
                                {agent.os.arch}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Wazuh Version */}
                        <td className="py-4 px-4 text-xs font-mono text-zinc-600 dark:text-zinc-300">
                          {agent.version || 'Unknown'}
                        </td>

                        {/* Group Config Status */}
                        <td className="py-4 px-4 text-xs">
                          {agent.group_config_status ? (
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium ${agent.group_config_status.toLowerCase() === 'synced'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800/40'
                                : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                                }`}
                            >
                              {agent.group_config_status}
                            </span>
                          ) : (
                            <span className="text-zinc-400 dark:text-zinc-500 text-xs">-</span>
                          )}
                        </td>

                        {/* Last Keepalive */}
                        <td className="py-4 px-4 text-xs text-zinc-500 dark:text-zinc-400">
                          {formatLastKeepAlive(agent.lastKeepAlive)}
                        </td>

                        {/* Actions */}
                        <td className="py-4 px-4 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(`/agents/${agent.id}`);
                            }}
                            className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 px-2.5 py-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                          >
                            Details →
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add / Enroll Agent Modal */}
      <AddAgentModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAgentCreated={() => handleManualRefresh()}
        groups={groups}
      />
    </div>
  );
}
