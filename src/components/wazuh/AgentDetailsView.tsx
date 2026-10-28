'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { AgentDetails } from '@/lib/wazuh/types/agents';
import type { WazuhGroup } from '@/lib/wazuh/types/groups';
import type { PlatformId } from '@/lib/wazuh/types/deployment';
import { AgentStatusBadge } from './AgentStatusBadge';
import { AgentInstallationGuide } from './AgentInstallationGuide';
import { AgentLogsViewer } from './AgentLogsViewer';
import { getMockAgentById, MOCK_WAZUH_GROUPS } from '@/lib/wazuh/mockData';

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
  const [copiedId, setCopiedId] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'logs' | 'guide'>('overview');

  // Restart agent action state
  const [isRestarting, setIsRestarting] = useState(false);
  const [restartStatus, setRestartStatus] = useState<string | null>(null);

  const loadData = useCallback(async (isManual = false) => {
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
        throw new Error(agentData.error?.message || 'Failed to load agent details from Wazuh.');
      }

      setAgent(agentData.data);

      const groupsData = await groupsRes.json();
      if (groupsData.success && Array.isArray(groupsData.data?.groups)) {
        setAllGroups(groupsData.data.groups);
      }
    } catch (err) {
      const mockFallback = getMockAgentById(agentId);
      if (mockFallback) {
        setAgent(mockFallback);
        setAllGroups(MOCK_WAZUH_GROUPS);
        setError(null);
      } else {
        setError(err instanceof Error ? err.message : 'Error fetching agent details.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [agentId]);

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
          const mockFallback = getMockAgentById(agentId);
          if (mockFallback) {
            setAgent(mockFallback);
            setAllGroups(MOCK_WAZUH_GROUPS);
            setError(null);
          } else {
            setError(err instanceof Error ? err.message : 'Error fetching agent details.');
          }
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
      setError(err instanceof Error ? err.message : 'Error deleting agent.');
      setIsDeleting(false);
    }
  };

  const handleRestart = async () => {
    if (!agent || agent.id === '000') return;
    const confirm = window.confirm(`Send restart command to Agent ${agent.name} (#${agent.id})?`);
    if (!confirm) return;

    setIsRestarting(true);
    setRestartStatus(null);

    try {
      const res = await fetch(`/api/wazuh/agents/${agent.id}/restart`, {
        method: 'POST',
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error?.message || 'Restart rejected by manager.');
      }

      setRestartStatus('Restart signal acknowledged by manager');
      setTimeout(() => setRestartStatus(null), 5000);
    } catch (err) {
      setRestartStatus(err instanceof Error ? err.message : 'Restart failed');
      setTimeout(() => setRestartStatus(null), 5000);
    } finally {
      setIsRestarting(false);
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

      const refreshRes = await fetch(`/api/wazuh/agents/${agentId}`);
      const refreshData = await refreshRes.json();
      if (refreshData.success) {
        setAgent(refreshData.data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error removing group.');
    } finally {
      setGroupActionLoading(false);
    }
  };

  const copyToClipboard = (text: string, isKey = false) => {
    navigator.clipboard.writeText(text);
    if (isKey) {
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    } else {
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    }
  };

  const detectedPlatform: PlatformId = (() => {
    const p = agent?.os?.platform?.toLowerCase() || '';
    if (p.includes('windows')) return 'windows';
    if (p.includes('linux') || p.includes('ubuntu') || p.includes('debian') || p.includes('centos') || p.includes('rhel')) return 'linux';
    if (p.includes('darwin') || p.includes('mac')) return 'macos';
    return 'linux';
  })();

  const formatLastKeepAlive = (dateStr?: string) => {
    if (!dateStr) return 'Never connected';
    if (dateStr === '9999-12-31T23:59:59+00:00') return 'Active (Manager daemon)';
    try {
      const date = new Date(dateStr);
      return date.toLocaleString();
    } catch {
      return dateStr;
    }
  };

  if (isLoading && !agent) {
    return (
      <div className="p-8 space-y-4">
        <div className="h-6 w-48 bg-zinc-200 dark:bg-[#1c2738] rounded animate-pulse" />
        <div className="h-32 w-full bg-zinc-100 dark:bg-[#0d1117] rounded-lg animate-pulse" />
      </div>
    );
  }

  if (error && !agent) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 font-mono">
        <h3 className="text-sm font-bold">Failed to load agent #{agentId}</h3>
        <p className="text-xs mt-1">{error}</p>
        <Link
          href="/"
          className="mt-4 inline-block px-3 py-1.5 rounded bg-zinc-800 text-white text-xs"
        >
          ← Return to Console
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-b border-zinc-200 dark:border-[#1c2738] pb-3">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="p-1.5 rounded-md bg-zinc-100 hover:bg-zinc-200 dark:bg-[#0d1117] dark:hover:bg-[#131924] border border-zinc-200 dark:border-[#1c2738] text-zinc-600 dark:text-zinc-300 transition"
            title="Back to Agents Overview"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-[#131924] text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-[#1c2738] font-bold">
                #{agent?.id}
              </span>
              <h1 className="text-base font-bold text-zinc-900 dark:text-white">
                {agent?.name}
              </h1>
              {agent && <AgentStatusBadge status={agent.status} />}
            </div>
            <p className="text-[11px] font-mono text-zinc-400 mt-0.5">
              IP: {agent?.ip || 'any'} &bull; OS: {agent?.os?.name || 'Unknown'} {agent?.os?.version || ''}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 self-end sm:self-auto">
          {restartStatus && (
            <span className="text-[11px] font-mono text-amber-500 bg-amber-500/10 px-2 py-1 rounded border border-amber-500/20">
              {restartStatus}
            </span>
          )}

          {agent && agent.id !== '000' && agent.status.toLowerCase() === 'active' && (
            <button
              type="button"
              onClick={handleRestart}
              disabled={isRestarting}
              className="px-3 py-1.5 text-xs font-mono font-medium rounded-md bg-zinc-100 hover:bg-zinc-200 dark:bg-[#0d1117] dark:hover:bg-[#131924] text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-[#1c2738] transition cursor-pointer disabled:opacity-50"
            >
              {isRestarting ? 'Sending Restart...' : 'Restart Agent'}
            </button>
          )}

          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={isLoading}
            className="px-3 py-1.5 text-xs font-mono font-medium rounded-md bg-zinc-100 hover:bg-zinc-200 dark:bg-[#0d1117] dark:hover:bg-[#131924] text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-[#1c2738] transition cursor-pointer disabled:opacity-50"
          >
            Refresh
          </button>

          {agent && agent.id !== '000' && (
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="px-3 py-1.5 text-xs font-mono font-medium rounded-md bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 transition cursor-pointer"
            >
              Delete
            </button>
          )}
        </div>
      </div>

      {/* Delete confirmation modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md p-5 rounded-lg bg-white dark:bg-[#0d1117] border border-rose-500/30 shadow-xl space-y-3 font-mono">
            <h3 className="text-sm font-bold text-rose-600 dark:text-rose-400">
              Confirm Agent Deletion
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Are you sure you want to permanently remove Agent <strong>{agent?.name}</strong> (#{agent?.id}) from the Wazuh Manager database?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="px-3 py-1.5 text-xs rounded bg-zinc-100 dark:bg-[#131924] text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="px-3 py-1.5 text-xs rounded bg-rose-600 hover:bg-rose-500 text-white cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1 border-b border-zinc-200 dark:border-[#1c2738] pb-1">
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`px-3 py-1.5 text-xs font-mono font-medium rounded-t-md transition cursor-pointer ${activeTab === 'overview'
            ? 'bg-zinc-100 dark:bg-[#0d1117] text-zinc-900 dark:text-white border-t border-x border-zinc-200 dark:border-[#1c2738]'
            : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
            }`}
        >
          Telemetry Overview
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('logs')}
          className={`px-3 py-1.5 text-xs font-mono font-medium rounded-t-md transition cursor-pointer ${activeTab === 'logs'
            ? 'bg-zinc-100 dark:bg-[#0d1117] text-zinc-900 dark:text-white border-t border-x border-zinc-200 dark:border-[#1c2738]'
            : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
            }`}
        >
          OSSEC Logs & Telemetry
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('guide')}
          className={`px-3 py-1.5 text-xs font-mono font-medium rounded-t-md transition cursor-pointer ${activeTab === 'guide'
            ? 'bg-zinc-100 dark:bg-[#0d1117] text-zinc-900 dark:text-white border-t border-x border-zinc-200 dark:border-[#1c2738]'
            : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
            }`}
        >
          Enrollment Guide
        </button>
      </div>

      {/* Tab 1: Telemetry Overview */}
      {activeTab === 'overview' && agent && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

          {/* Identity & Core Info */}
          <div className="p-4 rounded-lg bg-white dark:bg-[#0d1117] border border-zinc-200 dark:border-[#1c2738] space-y-3 font-mono">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Identity & Agent Status
            </h3>
            <div className="divide-y divide-zinc-200 dark:divide-[#1c2738] text-xs">
              <div className="py-2 flex justify-between">
                <span className="text-zinc-500">Agent ID</span>
                <span className="font-bold text-zinc-900 dark:text-white">{agent.id}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-zinc-500">Agent Name</span>
                <span className="text-zinc-900 dark:text-white">{agent.name}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-zinc-500">Status</span>
                <AgentStatusBadge status={agent.status} />
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-zinc-500">Cluster Node</span>
                <span className="text-zinc-900 dark:text-white">{agent.node_name || 'N/A'}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-zinc-500">Manager Daemon</span>
                <span className="text-zinc-900 dark:text-white">{agent.manager || 'localhost'}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-zinc-500">Registered Date</span>
                <span className="text-zinc-900 dark:text-white">{agent.dateAdd || 'N/A'}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-zinc-500">Last Keepalive</span>
                <span className="text-zinc-900 dark:text-white">{formatLastKeepAlive(agent.lastKeepAlive)}</span>
              </div>
            </div>
          </div>

          {/* System & Operating System */}
          <div className="p-4 rounded-lg bg-white dark:bg-[#0d1117] border border-zinc-200 dark:border-[#1c2738] space-y-3 font-mono">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Operating System & Version
            </h3>
            <div className="divide-y divide-zinc-200 dark:divide-[#1c2738] text-xs">
              <div className="py-2 flex justify-between">
                <span className="text-zinc-500">OS Name</span>
                <span className="font-bold text-zinc-900 dark:text-white">{agent.os?.name || 'Unknown'}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-zinc-500">OS Platform</span>
                <span className="text-zinc-900 dark:text-white">{agent.os?.platform || 'endpoint'}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-zinc-500">OS Version</span>
                <span className="text-zinc-900 dark:text-white">{agent.os?.version || 'N/A'}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-zinc-500">Architecture</span>
                <span className="text-zinc-900 dark:text-white">{agent.os?.arch || 'N/A'}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-zinc-500">Wazuh Version</span>
                <span className="text-zinc-900 dark:text-white font-bold">{agent.version || 'N/A'}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-zinc-500">Reported IP</span>
                <span className="text-zinc-900 dark:text-white">{agent.ip || 'Unknown'}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-zinc-500">Registration IP</span>
                <span className="text-zinc-900 dark:text-white">{agent.registerIP || 'any'}</span>
              </div>
            </div>
          </div>

          {/* Configuration Groups & Policy */}
          <div className="p-4 rounded-lg bg-white dark:bg-[#0d1117] border border-zinc-200 dark:border-[#1c2738] space-y-3 font-mono">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Configuration Groups
            </h3>

            {/* Assigned Groups list */}
            <div className="space-y-1.5">
              {agent.group && agent.group.length > 0 ? (
                agent.group.map((grp) => (
                  <div
                    key={grp}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded bg-zinc-100 dark:bg-[#131924] border border-zinc-200 dark:border-[#1c2738] text-xs"
                  >
                    <span className="text-zinc-900 dark:text-white">{grp}</span>
                    <button
                      type="button"
                      disabled={groupActionLoading}
                      onClick={() => handleRemoveGroup(grp)}
                      className="text-rose-500 hover:text-rose-400 text-[10px] cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))
              ) : (
                <p className="text-xs text-zinc-500 italic">No groups assigned</p>
              )}
            </div>

            {/* Assign group form */}
            <div className="pt-2 border-t border-zinc-200 dark:border-[#1c2738]">
              <div className="flex gap-1.5">
                <select
                  value={selectedGroupToAdd}
                  onChange={(e) => setSelectedGroupToAdd(e.target.value)}
                  className="flex-1 px-2 py-1 text-xs bg-zinc-50 dark:bg-[#07090e] border border-zinc-200 dark:border-[#1c2738] rounded text-zinc-900 dark:text-white focus:outline-none"
                >
                  <option value="">Select group to add...</option>
                  {allGroups
                    .filter((g) => !agent.group?.includes(g.name))
                    .map((g) => (
                      <option key={g.name} value={g.name}>
                        {g.name}
                      </option>
                    ))}
                </select>
                <button
                  type="button"
                  disabled={!selectedGroupToAdd || groupActionLoading}
                  onClick={handleAssignGroup}
                  className="px-2.5 py-1 text-xs bg-[#e01e37] hover:bg-[#c1121f] text-white rounded font-medium disabled:opacity-40 cursor-pointer"
                >
                  Add
                </button>
              </div>
            </div>

            {/* Agent Auth Key (if present) */}
            {agent.key && (
              <div className="pt-3 border-t border-zinc-200 dark:border-[#1c2738] space-y-1">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] text-zinc-400 uppercase">Authentication Key</span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(agent.key!, true)}
                    className="text-[10px] text-[#e01e37] hover:underline cursor-pointer"
                  >
                    {copiedKey ? 'Copied!' : 'Copy Key'}
                  </button>
                </div>
                <div className="p-2 rounded bg-zinc-100 dark:bg-[#07090e] text-[10px] break-all border border-zinc-200 dark:border-[#1c2738] text-zinc-600 dark:text-zinc-400 select-all">
                  {agent.key}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Logs Viewer */}
      {activeTab === 'logs' && (
        <div className="rounded-lg border border-zinc-200 dark:border-[#1c2738] bg-white dark:bg-[#0d1117] p-4">
          <AgentLogsViewer agentId={agentId} />
        </div>
      )}

      {/* Tab 3: Installation Guide */}
      {activeTab === 'guide' && agent && (
        <div className="rounded-lg border border-zinc-200 dark:border-[#1c2738] bg-white dark:bg-[#0d1117] p-4 font-mono">
          {agent.deployment ? (
            <AgentInstallationGuide
              deployment={agent.deployment}
              initialPlatform={detectedPlatform}
              showHostDetails={false}
            />
          ) : (
            <div className="p-4 text-xs text-zinc-500">
              Agent #{agent.id} is already enrolled. Deployment script templates are generated during new agent registration.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
