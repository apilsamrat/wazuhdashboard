'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { AgentDetails } from '@/lib/wazuh/types/agents';
import type { WazuhGroup } from '@/lib/wazuh/types/groups';
import type { PlatformId } from '@/lib/wazuh/types/deployment';
import { AgentStatusBadge } from './AgentStatusBadge';
import { AgentInstallationGuide } from './AgentInstallationGuide';
import { AgentLogsViewer } from './AgentLogsViewer';

interface AgentDetailsViewProps {
  agentId: string;
}

export function AgentDetailsView({ agentId }: AgentDetailsViewProps) {
  const router = useRouter();
  const [agent, setAgent] = useState<AgentDetails | null>(null);
  const [allGroups, setAllGroups] = useState<WazuhGroup[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedGroupToAdd, setSelectedGroupToAdd] = useState('');
  const [groupActionLoading, setGroupActionLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'logs' | 'guide'>('overview');

  const loadData = async (isManual = false) => {
    if (isManual) {
      setIsLoading(true);
      setError(null);
    }

    try {
      const [agentRes, groupsRes] = await Promise.all([
        fetch(`/api/wazuh/agents/${agentId}`),
        fetch('/api/wazuh/groups'),
      ]);

      const agentData = await agentRes.json();
      if (!agentRes.ok || !agentData.success) {
        throw new Error(agentData.error?.message || 'Failed to load agent details.');
      }

      setAgent(agentData.data);

      const groupsData = await groupsRes.json();
      if (groupsData.success && Array.isArray(groupsData.data?.groups)) {
        setAllGroups(groupsData.data.groups);
      }
    } catch (err) {
      console.error(`[AgentDetailsView] ✗ Error fetching agent ${agentId}:`, err);
      setError(err instanceof Error ? err.message : 'Error fetching agent details.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const [agentRes, groupsRes] = await Promise.all([
          fetch(`/api/wazuh/agents/${agentId}`),
          fetch('/api/wazuh/groups'),
        ]);

        const agentData = await agentRes.json();
        if (cancelled) return;
        if (!agentRes.ok || !agentData.success) {
          throw new Error(agentData.error?.message || 'Failed to load agent details.');
        }

        setAgent(agentData.data);

        const groupsData = await groupsRes.json();
        if (cancelled) return;
        if (groupsData.success && Array.isArray(groupsData.data?.groups)) {
          setAllGroups(groupsData.data.groups);
        }
      } catch (err) {
        if (!cancelled) {
          console.error(`[AgentDetailsView] ✗ Error fetching agent ${agentId}:`, err);
          setError(err instanceof Error ? err.message : 'Error fetching agent details.');
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    init();

    return () => {
      cancelled = true;
    };
  }, [agentId]);

  const handleDelete = async () => {
    setIsDeleting(true);
    setError(null);

    try {
      const res = await fetch(`/api/wazuh/agents/${agentId}?purge=true&older_than=0s`, {
        method: 'DELETE',
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error?.message || 'Failed to delete agent.');
      }

      router.push('/');
    } catch (err) {
      console.error(`[AgentDetailsView] ✗ Delete error:`, err);
      setError(err instanceof Error ? err.message : 'Error deleting agent.');
      setIsDeleting(false);
    }
  };

  const handleAssignGroup = async () => {
    if (!selectedGroupToAdd) return;
    setGroupActionLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/wazuh/agents/${agentId}/group/${selectedGroupToAdd}`, {
        method: 'PUT',
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error?.message || 'Failed to assign group.');
      }

      // Refresh agent details
      const refreshRes = await fetch(`/api/wazuh/agents/${agentId}`);
      const refreshData = await refreshRes.json();
      if (refreshData.success) {
        setAgent(refreshData.data);
      }
      setSelectedGroupToAdd('');
    } catch (err) {
      console.error(`[AgentDetailsView] ✗ Assign group error:`, err);
      setError(err instanceof Error ? err.message : 'Error assigning group.');
    } finally {
      setGroupActionLoading(false);
    }
  };

  const handleRemoveGroup = async (groupName: string) => {
    setGroupActionLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/wazuh/agents/${agentId}/group/${groupName}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error?.message || 'Failed to remove group.');
      }

      // Refresh agent details
      const refreshRes = await fetch(`/api/wazuh/agents/${agentId}`);
      const refreshData = await refreshRes.json();
      if (refreshData.success) {
        setAgent(refreshData.data);
      }
    } catch (err) {
      console.error(`[AgentDetailsView] ✗ Remove group error:`, err);
      setError(err instanceof Error ? err.message : 'Error removing group.');
    } finally {
      setGroupActionLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  // Detected OS platform for installation guide
  const detectedPlatform: PlatformId = (() => {
    const p = agent?.os?.platform?.toLowerCase() || '';
    if (p.includes('windows')) return 'windows';
    if (p.includes('linux') || p.includes('ubuntu') || p.includes('debian') || p.includes('centos') || p.includes('rhel')) return 'linux';
    if (p.includes('darwin') || p.includes('mac')) return 'macos';
    return 'macos';
  })();

  const formatLastKeepAlive = (dateStr?: string) => {
    if (!dateStr) return 'Never connected';
    try {
      const date = new Date(dateStr);
      return date.toLocaleString();
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Navigation */}
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white transition px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 shadow-sm"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          <span>Back to Dashboard</span>
        </Link>

        {agent && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadData(true)}
              disabled={isLoading}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-white hover:bg-zinc-100 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800 transition flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <svg
                className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span>Refresh</span>
            </button>

            {agent.id !== '000' && (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 dark:text-rose-300 dark:border-rose-800/40 transition cursor-pointer"
              >
                Delete Agent
              </button>
            )}
          </div>
        )}
      </div>

      {/* Main Agent Details Banner */}
      {isLoading && !agent ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-4 animate-pulse">
          <div className="h-7 w-64 bg-zinc-200 dark:bg-zinc-800 rounded" />
          <div className="h-4 w-48 bg-zinc-200/60 dark:bg-zinc-800/60 rounded" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4">
            <div className="h-16 bg-zinc-100 dark:bg-zinc-900 rounded-xl" />
            <div className="h-16 bg-zinc-100 dark:bg-zinc-900 rounded-xl" />
            <div className="h-16 bg-zinc-100 dark:bg-zinc-900 rounded-xl" />
            <div className="h-16 bg-zinc-100 dark:bg-zinc-900 rounded-xl" />
          </div>
        </div>
      ) : error && !agent ? (
        <div className="p-8 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 text-center space-y-3">
          <p className="text-sm font-semibold text-rose-800 dark:text-rose-300">{error}</p>
          <Link
            href="/"
            className="inline-block text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Return to Agents Dashboard
          </Link>
        </div>
      ) : agent ? (
        <>
          {/* Header Card */}
          <div className="p-6 rounded-2xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800/80 shadow-sm dark:shadow-xl space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <span className="font-mono text-sm px-3 py-1.5 rounded-xl bg-zinc-100 text-indigo-700 border border-zinc-200 dark:bg-zinc-900 dark:text-indigo-400 dark:border-zinc-800 font-bold">
                  ID: {agent.id}
                </span>
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-white flex items-center gap-2.5">
                    {agent.name}
                    {agent.id === '000' && (
                      <span className="px-2 py-0.5 rounded text-xs bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/20 dark:text-indigo-300 dark:border-transparent font-normal">
                        Manager
                      </span>
                    )}
                  </h1>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Registered Endpoint Host &bull; {agent.os?.name || 'Unknown OS'} {agent.os?.version || ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <AgentStatusBadge status={agent.status} />
                <span className="font-mono text-xs text-zinc-600 dark:text-zinc-400 px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                  {agent.version || 'v4.14.8'}
                </span>
              </div>
            </div>

            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs border-t border-zinc-200 dark:border-zinc-800/60">
              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/80 dark:border-zinc-800/60">
                <span className="text-zinc-500 block text-[11px] mb-0.5">Assigned IP</span>
                <span className="font-mono font-semibold text-zinc-800 dark:text-zinc-200">
                  {agent.ip || 'Unknown'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/80 dark:border-zinc-800/60">
                <span className="text-zinc-500 block text-[11px] mb-0.5">Manager Node</span>
                <span className="font-medium text-zinc-800 dark:text-zinc-200">
                  {agent.node_name || 'node01'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/80 dark:border-zinc-800/60">
                <span className="text-zinc-500 block text-[11px] mb-0.5">Sync Status</span>
                <span className="capitalize font-medium text-emerald-600 dark:text-emerald-400">
                  {agent.group_config_status || 'synced'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/80 dark:border-zinc-800/60">
                <span className="text-zinc-500 block text-[11px] mb-0.5">Last Keepalive</span>
                <span className="text-zinc-700 dark:text-zinc-300">
                  {formatLastKeepAlive(agent.lastKeepAlive)}
                </span>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-2">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-2 ${activeTab === 'overview'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-900'
                }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <span>Overview & Specs</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('logs')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-2 ${activeTab === 'logs'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-900'
                }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h7" />
              </svg>
              <span>Live Logs & Telemetry</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('guide')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-2 ${activeTab === 'guide'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-900'
                }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
              </svg>
              <span>Installation Commands</span>
            </button>
          </div>

          {/* TAB 1: OVERVIEW & SPECS */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* System & OS Info Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* OS Details */}
                <div className="p-5 rounded-2xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Operating System & Kernel
                  </h3>
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between py-1 border-b border-zinc-100 dark:border-zinc-900">
                      <span className="text-zinc-500">OS Name</span>
                      <span className="font-semibold text-zinc-900 dark:text-white">{agent.os?.name || 'Unknown'}</span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-zinc-100 dark:border-zinc-900">
                      <span className="text-zinc-500">Version</span>
                      <span className="font-mono text-zinc-800 dark:text-zinc-300">{agent.os?.version || 'N/A'}</span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-zinc-100 dark:border-zinc-900">
                      <span className="text-zinc-500">Platform</span>
                      <span className="font-mono text-zinc-800 dark:text-zinc-300">{agent.os?.platform || 'N/A'}</span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-zinc-100 dark:border-zinc-900">
                      <span className="text-zinc-500">Architecture</span>
                      <span className="font-mono text-indigo-600 dark:text-indigo-400">{agent.os?.arch || 'N/A'}</span>
                    </div>
                    <div className="py-1">
                      <span className="text-zinc-500 block mb-1">Uname String</span>
                      <span className="font-mono text-[11px] text-zinc-700 dark:text-zinc-400 break-all select-all block bg-zinc-100 dark:bg-zinc-900/60 p-2 rounded-lg border border-zinc-200 dark:border-zinc-800">
                        {agent.os?.uname || 'No uname available'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Network & Registration Details */}
                <div className="p-5 rounded-2xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Registration & Network
                  </h3>
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between py-1 border-b border-zinc-100 dark:border-zinc-900">
                      <span className="text-zinc-500">Assigned IP</span>
                      <span className="font-mono text-zinc-800 dark:text-zinc-200">{agent.ip || 'any'}</span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-zinc-100 dark:border-zinc-900">
                      <span className="text-zinc-500">Registration IP</span>
                      <span className="font-mono text-zinc-800 dark:text-zinc-300">{agent.registerIP || 'any'}</span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-zinc-100 dark:border-zinc-900">
                      <span className="text-zinc-500">Manager Node</span>
                      <span className="font-mono text-zinc-800 dark:text-zinc-300">{agent.node_name || 'node01'}</span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-zinc-100 dark:border-zinc-900">
                      <span className="text-zinc-500">Date Enrolled</span>
                      <span className="text-zinc-800 dark:text-zinc-300">{formatLastKeepAlive(agent.dateAdd)}</span>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span className="text-zinc-500">Config Checksum</span>
                      <span className="font-mono text-[11px] text-zinc-600 dark:text-zinc-400 truncate max-w-[200px]">
                        {agent.configSum || 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Group Management Section */}
              <div className="p-5 rounded-2xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Group Membership
                  </h3>
                  <span className="text-[11px] text-zinc-500">
                    Agents inherit configuration rules from their assigned groups.
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {agent.group && agent.group.length > 0 ? (
                    agent.group.map((grp) => (
                      <span
                        key={grp}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium bg-zinc-100 text-zinc-800 border border-zinc-200 dark:bg-zinc-900 dark:text-zinc-200 dark:border-zinc-800"
                      >
                        <span>{grp}</span>
                        {agent.group && agent.group.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveGroup(grp)}
                            disabled={groupActionLoading}
                            className="text-zinc-400 hover:text-rose-500 transition cursor-pointer text-sm leading-none"
                            title={`Remove from ${grp}`}
                          >
                            ×
                          </button>
                        )}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-zinc-500">No group assigned.</span>
                  )}
                </div>

                {/* Add to Group Control */}
                <div className="flex items-center gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-900 max-w-md">
                  <select
                    value={selectedGroupToAdd}
                    onChange={(e) => setSelectedGroupToAdd(e.target.value)}
                    className="flex-1 px-3 py-1.5 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-lg text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="">Select group to assign...</option>
                    {allGroups
                      .filter((g) => !agent.group?.includes(g.name))
                      .map((g) => (
                        <option key={g.name} value={g.name}>
                          {g.name} ({g.count} agents)
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAssignGroup}
                    disabled={!selectedGroupToAdd || groupActionLoading}
                    className="px-3.5 py-1.5 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white transition cursor-pointer shrink-0"
                  >
                    {groupActionLoading ? 'Assigning...' : '+ Add'}
                  </button>
                </div>
              </div>

              {/* Authentication Key Card */}
              {agent.key && (
                <div className="p-5 rounded-2xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                        Agent Authentication Key
                      </h3>
                      <p className="text-[11px] text-zinc-500 mt-0.5">
                        Used to authenticate this agent with the Wazuh Manager keystore.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(agent.key!)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-600/20 hover:bg-indigo-100 dark:hover:bg-indigo-600/30 text-indigo-700 dark:text-indigo-300 font-medium text-xs border border-indigo-200 dark:border-indigo-500/30 transition cursor-pointer"
                    >
                      {copiedKey ? '✓ Copied' : 'Copy Key'}
                    </button>
                  </div>
                  <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 font-mono text-xs text-zinc-800 dark:text-zinc-300 break-all select-all">
                    {agent.key}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: LIVE LOGS & TELEMETRY */}
          {activeTab === 'logs' && (
            <AgentLogsViewer
              agentId={agent.id}
              agentName={agent.name}
              osPlatform={agent.os?.platform}
            />
          )}

          {/* TAB 3: INSTALLATION GUIDE */}
          {activeTab === 'guide' && (
            <div className="space-y-4">
              {agent.deployment ? (
                <AgentInstallationGuide
                  deployment={agent.deployment}
                  initialPlatform={detectedPlatform}
                  showHostDetails={false}
                />
              ) : (
                <div className="py-12 text-center space-y-2 p-8 rounded-2xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-sm">
                  <p className="text-sm text-zinc-800 dark:text-zinc-300 font-medium">
                    Deployment instructions could not be generated for this agent.
                  </p>
                  <p className="text-xs text-zinc-500">
                    Verify that the agent authentication key service is reachable.
                  </p>
                </div>
              )}
            </div>
          )}
        </>
      ) : null}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-500 dark:text-rose-400">
              <span className="p-2 rounded-xl bg-rose-50 dark:bg-rose-500/20">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </span>
              <div>
                <h3 className="text-base font-bold text-zinc-900 dark:text-white">Delete Agent Registration</h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
              Are you sure you want to delete <strong className="text-zinc-900 dark:text-white font-mono">{agent?.name}</strong> (ID: {agentId})? The agent credentials will be permanently purged from the manager database.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={isDeleting}
                className="px-4 py-2 text-xs font-semibold text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="px-4 py-2 text-xs font-semibold text-white rounded-xl bg-rose-600 hover:bg-rose-500 transition shadow-lg shadow-rose-600/20 cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Yes, Delete Agent'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
