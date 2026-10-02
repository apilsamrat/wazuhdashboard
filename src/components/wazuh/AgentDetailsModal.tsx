'use client';

import { useEffect, useState } from 'react';
import type { AgentDetails } from '@/lib/wazuh/types/agents';
import type { WazuhGroup } from '@/lib/wazuh/types/groups';
import { AgentStatusBadge } from './AgentStatusBadge';
import { AgentInstallationGuide } from './AgentInstallationGuide';
import { ChangePasswordModal } from './ChangePasswordModal';

interface AgentDetailsModalProps {
  agentId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onAgentDeleted: () => void;
  allGroups: WazuhGroup[];
}

export function AgentDetailsModal({
  agentId,
  isOpen,
  onClose,
  onAgentDeleted,
  allGroups,
}: AgentDetailsModalProps) {
  const [agent, setAgent] = useState<AgentDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedGroupToAdd, setSelectedGroupToAdd] = useState('');
  const [groupActionLoading, setGroupActionLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'guide'>('overview');
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [prevAgentId, setPrevAgentId] = useState(agentId);
  if (agentId !== prevAgentId) {
    setPrevAgentId(agentId);
    setIsLoading(true);
    setError(null);
    setShowDeleteConfirm(false);
    setActiveTab('overview');
  }

  useEffect(() => {
    if (!agentId || !isOpen) return;

    let cancelled = false;
    console.log(`[AgentDetails] → Fetching agent details for ID: ${agentId}`);

    fetch(`/api/wazuh/agents/${agentId}`)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        if (!data.success) {
          console.error(`[AgentDetails] ✗ Failed to load agent ${agentId}:`, data);
          throw new Error(data.error?.message || 'Failed to load agent details.');
        }
        console.log(`[AgentDetails] ✓ Loaded details for agent ${agentId}:`, data.data);
        setAgent(data.data);
      })
      .catch((err) => {
        if (!cancelled) {
          console.error(`[AgentDetails] ✗ Error fetching agent ${agentId}:`, err);
          setError(err instanceof Error ? err.message : 'Error fetching agent details.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [agentId, isOpen]);

  if (!isOpen || !agentId) return null;

  const handleDelete = async () => {
    setIsDeleting(true);
    setError(null);
    console.log(`[AgentDetails] → Requesting deletion of agent ${agentId}`);

    try {
      const res = await fetch(`/api/wazuh/agents/${agentId}?purge=true&older_than=0s`, {
        method: 'DELETE',
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        console.error(`[AgentDetails] ✗ Deletion failed:`, data);
        throw new Error(data.error?.message || 'Failed to delete agent.');
      }

      console.log(`[AgentDetails] ✓ Agent ${agentId} deleted successfully:`, data);
      onAgentDeleted();
      onClose();
    } catch (err) {
      console.error(`[AgentDetails] ✗ Delete error:`, err);
      setError(err instanceof Error ? err.message : 'Error deleting agent.');
      setIsDeleting(false);
    }
  };

  const handleAssignGroup = async () => {
    if (!selectedGroupToAdd) return;
    setGroupActionLoading(true);
    setError(null);
    console.log(`[AgentDetails] → Assigning agent ${agentId} to group "${selectedGroupToAdd}"`);

    try {
      const res = await fetch(`/api/wazuh/agents/${agentId}/group/${selectedGroupToAdd}`, {
        method: 'PUT',
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        console.error(`[AgentDetails] ✗ Group assignment failed:`, data);
        throw new Error(data.error?.message || 'Failed to assign group.');
      }

      console.log(`[AgentDetails] ✓ Group "${selectedGroupToAdd}" assigned successfully to agent ${agentId}`);

      // Refresh agent details
      const refreshRes = await fetch(`/api/wazuh/agents/${agentId}`);
      const refreshData = await refreshRes.json();
      if (refreshData.success) {
        setAgent(refreshData.data);
      }
      setSelectedGroupToAdd('');
    } catch (err) {
      console.error(`[AgentDetails] ✗ Assign group error:`, err);
      setError(err instanceof Error ? err.message : 'Error assigning group.');
    } finally {
      setGroupActionLoading(false);
    }
  };

  const handleRemoveGroup = async (groupName: string) => {
    setGroupActionLoading(true);
    setError(null);
    console.log(`[AgentDetails] → Removing agent ${agentId} from group "${groupName}"`);

    try {
      const res = await fetch(`/api/wazuh/agents/${agentId}/group/${groupName}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        console.error(`[AgentDetails] ✗ Group removal failed:`, data);
        throw new Error(data.error?.message || 'Failed to remove group.');
      }

      console.log(`[AgentDetails] ✓ Agent ${agentId} removed from group "${groupName}"`);

      // Refresh agent details
      const refreshRes = await fetch(`/api/wazuh/agents/${agentId}`);
      const refreshData = await refreshRes.json();
      if (refreshData.success) {
        setAgent(refreshData.data);
      }
    } catch (err) {
      console.error(`[AgentDetails] ✗ Remove group error:`, err);
      setError(err instanceof Error ? err.message : 'Error removing group.');
    } finally {
      setGroupActionLoading(false);
    }
  };

  const copyKey = () => {
    if (agent?.key) {
      navigator.clipboard.writeText(agent.key);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-3xl rounded-2xl bg-zinc-900 border border-zinc-800 shadow-2xl p-5 sm:p-7 text-left space-y-6 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-zinc-800/80 pb-4">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm px-2.5 py-1.5 rounded-lg bg-zinc-800 text-indigo-300 border border-zinc-700 font-semibold">
              ID: {agentId}
            </span>
            <div>
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                {agent?.name || 'Agent Details'}
                {agent && <AgentStatusBadge status={agent.status} />}
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                {agentId === '000'
                  ? 'Wazuh Central Manager Host'
                  : agent?.node_name
                    ? `Node: ${agent.node_name}`
                    : 'Monitored Host'}
                {agent?.manager && ` • Managed by ${agent.manager}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Installation Guide Toggle Button in Header */}
            {agentId !== '000' && !isLoading && (
              <button
                type="button"
                onClick={() => setActiveTab(activeTab === 'overview' ? 'guide' : 'overview')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${activeTab === 'guide'
                  ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm'
                  }`}
                title="View step-by-step deployment and installation commands"
              >
                {activeTab === 'guide' ? (
                  <>
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                    </svg>
                    Back to Details
                  </>
                ) : (
                  <>
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    Installation Guide
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition cursor-pointer"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-800/50 text-xs text-rose-300">
            {error}
          </div>
        )}

        {/* Tab Switcher Bar (for agents other than Manager) */}
        {agentId !== '000' && !isLoading && (
          <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-3">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${activeTab === 'overview'
                ? 'bg-zinc-800 text-white font-semibold shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
                }`}
            >
              Overview & Configuration
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('guide')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${activeTab === 'guide'
                ? 'bg-indigo-600 text-white font-semibold shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
                }`}
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              Installation Guide & Commands
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="py-12 space-y-4">
            <div className="h-6 w-48 bg-zinc-800 rounded animate-pulse" />
            <div className="grid grid-cols-2 gap-4">
              <div className="h-20 bg-zinc-800/50 rounded-xl animate-pulse" />
              <div className="h-20 bg-zinc-800/50 rounded-xl animate-pulse" />
            </div>
          </div>
        ) : agent ? (
          activeTab === 'guide' ? (
            /* TAB: INSTALLATION GUIDE */
            <div className="space-y-4 animate-fade-in">
              {agent.deployment ? (
                <AgentInstallationGuide
                  deployment={agent.deployment}
                  showHostDetails={true}
                />
              ) : (
                <div className="py-8 text-center space-y-2">
                  <p className="text-sm text-zinc-300">
                    Deployment instructions could not be generated for this agent.
                  </p>
                  <p className="text-xs text-zinc-500">
                    Verify that the Wazuh API key service is accessible.
                  </p>
                </div>
              )}
            </div>
          ) : (
            /* TAB: OVERVIEW & CONFIGURATION */
            <div className="space-y-6 animate-fade-in">
              {/* System & OS Info Grid */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-3">
                  Operating System & Platform
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800/80">
                    <span className="text-zinc-500 block mb-1">OS Name & Version</span>
                    <span className="font-medium text-white">
                      {agent.os?.name || 'Unknown'} {agent.os?.version || ''}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800/80">
                    <span className="text-zinc-500 block mb-1">Architecture</span>
                    <span className="font-mono text-indigo-400 font-semibold">
                      {agent.os?.arch || 'N/A'}
                    </span>
                  </div>

                  {agent.os?.uname && (
                    <div className="sm:col-span-2 p-3.5 rounded-xl bg-zinc-950 border border-zinc-800/80 font-mono text-[11px] text-zinc-300 break-all">
                      <span className="text-zinc-500 block font-sans mb-1 text-xs">Kernel / Uname</span>
                      {agent.os.uname}
                    </div>
                  )}
                </div>
              </div>

              {/* Network & Agent Metadata */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-3">
                  Network & Telemetry
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800/80">
                    <span className="text-zinc-500 block mb-1">Current IP</span>
                    <span className="font-mono text-zinc-200">{agent.ip || 'Unknown'}</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800/80">
                    <span className="text-zinc-500 block mb-1">Registered IP</span>
                    <span className="font-mono text-zinc-200">{agent.registerIP || 'any'}</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800/80">
                    <span className="text-zinc-500 block mb-1">Wazuh Version</span>
                    <span className="font-mono text-zinc-200">{agent.version || 'N/A'}</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800/80">
                    <span className="text-zinc-500 block mb-1">Date Enrolled</span>
                    <span className="text-zinc-300">
                      {agent.dateAdd ? new Date(agent.dateAdd).toLocaleDateString() : 'N/A'}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800/80">
                    <span className="text-zinc-500 block mb-1">Group Config Status</span>
                    <span className="text-emerald-400 font-medium">
                      {agent.group_config_status || 'synced'}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800/80">
                    <span className="text-zinc-500 block mb-1">Last Heartbeat</span>
                    <span className="text-zinc-300">
                      {agent.lastKeepAlive && agent.lastKeepAlive !== '9999-12-31T23:59:59+00:00'
                        ? new Date(agent.lastKeepAlive).toLocaleTimeString()
                        : 'Active'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Key Section (if available) */}
              {agent.key && (
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                    <span>Enrollment Client Key</span>
                    <button
                      type="button"
                      onClick={copyKey}
                      className="text-indigo-400 hover:text-indigo-300 normal-case font-medium flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey ? '✓ Copied' : 'Copy Key'}
                    </button>
                  </div>
                  <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 font-mono text-xs text-zinc-300 break-all select-all">
                    {agent.key}
                  </div>
                </div>
              )}

              {/* Groups Management */}
              {agentId !== '000' && (
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-3">
                    Assigned Groups
                  </h4>
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                      {agent.group && agent.group.length > 0 ? (
                        agent.group.map((grp) => (
                          <span
                            key={grp}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium bg-zinc-800 text-zinc-200 border border-zinc-700"
                          >
                            {grp}
                            <button
                              type="button"
                              onClick={() => handleRemoveGroup(grp)}
                              disabled={groupActionLoading}
                              title="Remove from group"
                              className="text-zinc-400 hover:text-rose-400 transition cursor-pointer"
                            >
                              ×
                            </button>
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-zinc-500">No custom groups assigned.</span>
                      )}
                    </div>

                    {/* Add to group controls */}
                    <div className="flex items-center gap-2 pt-1">
                      <select
                        value={selectedGroupToAdd}
                        onChange={(e) => setSelectedGroupToAdd(e.target.value)}
                        aria-label="Select group to assign"
                        className="text-xs px-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      >
                        <option value="">Select group to assign...</option>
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
                        onClick={handleAssignGroup}
                        disabled={!selectedGroupToAdd || groupActionLoading}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 disabled:opacity-50 transition cursor-pointer"
                      >
                        Assign Group
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Danger Zone: Delete Agent */}
              {agentId !== '000' && (
                <div className="pt-4 border-t border-zinc-800/80">
                  {showDeleteConfirm ? (
                    <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800/60 space-y-3">
                      <p className="text-xs font-semibold text-rose-300">
                        Are you sure you want to delete agent &quot;{agent.name}&quot; (ID: {agent.id})?
                      </p>
                      <p className="text-[11px] text-rose-200/80 leading-relaxed">
                        This will remove the agent from the Wazuh Manager registry immediately.
                      </p>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={handleDelete}
                          disabled={isDeleting}
                          className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-500 text-white transition cursor-pointer"
                        >
                          {isDeleting ? 'Deleting...' : 'Yes, Delete Agent'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowDeleteConfirm(false)}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg text-zinc-400 hover:text-white transition cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xs font-semibold text-zinc-300">Delete Agent</span>
                        <p className="text-[11px] text-zinc-500">Unenroll and remove this endpoint from manager</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowDeleteConfirm(true)}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-rose-800/60 text-rose-400 hover:bg-rose-950/30 transition cursor-pointer"
                      >
                        Delete Agent
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Manager Security Actions for Agent 000 */}
              {agentId === '000' && (
                <div className="pt-4 border-t border-zinc-800/80">
                  <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <span className="text-xs font-semibold text-zinc-200 block">
                          Manager API Security
                        </span>
                        <p className="text-[11px] text-zinc-500 mt-0.5">
                          Change password for Wazuh server API user &quot;wazuh&quot;
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsChangePasswordOpen(true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-500 text-white transition shadow-sm cursor-pointer shrink-0"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                        Change API Password
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )
        ) : null}
      </div>

      <ChangePasswordModal
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
      />
    </div>
  );
}
