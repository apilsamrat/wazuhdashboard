'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { WazuhHeader } from '@/components/wazuh/WazuhHeader';
import { AgentList } from '@/components/wazuh/AgentList';
import { GroupsList } from '@/components/wazuh/GroupsList';
import { VulnerabilitiesView } from '@/components/wazuh/VulnerabilitiesView';
import { AlertsView } from '@/components/wazuh/AlertsView';
import { MitreAttackView } from '@/components/wazuh/MitreAttackView';
import { FimView } from '@/components/wazuh/FimView';
import { ScaView } from '@/components/wazuh/ScaView';
import { ComplianceView } from '@/components/wazuh/ComplianceView';
import { InventoryView } from '@/components/wazuh/InventoryView';
import { ClusterView } from '@/components/wazuh/ClusterView';
import { WazuhCommandPalette } from '@/components/wazuh/WazuhCommandPalette';
import { ChangePasswordModal } from '@/components/wazuh/ChangePasswordModal';
import { useDataMode } from '@/lib/wazuh/useDataMode';
import type { WazuhAgent } from '@/lib/wazuh/types/agents';
import type { WazuhGroup } from '@/lib/wazuh/types/groups';
import {
  MOCK_WAZUH_AGENTS,
  MOCK_WAZUH_GROUPS,
  MOCK_WAZUH_VULNERABILITIES,
  MOCK_WAZUH_ALERTS,
  MOCK_WAZUH_CLUSTER_STATUS,
  MOCK_MITRE_TACTICS,
  MOCK_FIM_EVENTS,
  MOCK_SCA_POLICIES,
  MOCK_SCA_CHECKS,
  MOCK_COMPLIANCE_FRAMEWORKS,
  MOCK_COMPLIANCE_REQUIREMENTS,
  MOCK_SYSCOLLECTOR_INVENTORY,
} from '@/lib/wazuh/mockData';

export type SocConsoleTab =
  | 'agents'
  | 'vulnerabilities'
  | 'alerts'
  | 'mitre'
  | 'fim'
  | 'sca'
  | 'compliance'
  | 'inventory'
  | 'cluster'
  | 'groups';

export default function WazuhOperationsDashboard() {
  const { dataMode, toggleDataMode, isMock } = useDataMode();

  // Active top-level SOC view tab
  const [activeTab, setActiveTab] = useState<SocConsoleTab>('agents');

  // Live stats from actual API responses
  const [liveStats, setLiveStats] = useState<{
    total: number;
    active: number;
    disconnected: number;
    apiStatus: 'checking' | 'connected' | 'error';
    latencyMs?: number | null;
  }>({
    total: 0,
    active: 0,
    disconnected: 0,
    apiStatus: 'checking',
    latencyMs: null,
  });

  // Fleet state
  const [liveAgents, setLiveAgents] = useState<WazuhAgent[]>([]);
  const [liveGroups, setLiveGroups] = useState<WazuhGroup[]>([]);

  // Dialog & search state
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [filterShortcut, setFilterShortcut] = useState<string | null>(null);

  // Active dataset depending on data mode
  const currentAgents = useMemo(() => {
    return isMock ? MOCK_WAZUH_AGENTS : liveAgents;
  }, [isMock, liveAgents]);

  const currentGroups = useMemo(() => {
    return isMock ? MOCK_WAZUH_GROUPS : liveGroups;
  }, [isMock, liveGroups]);

  const currentStats = useMemo(() => {
    if (isMock) {
      return {
        total: MOCK_WAZUH_AGENTS.length,
        active: MOCK_WAZUH_AGENTS.filter((a) => a.status.toLowerCase() === 'active').length,
        disconnected: MOCK_WAZUH_AGENTS.filter((a) => a.status.toLowerCase() === 'disconnected').length,
        apiStatus: 'connected' as const,
        latencyMs: 6,
      };
    }
    return liveStats;
  }, [isMock, liveStats]);

  // Global key combination (⌘K / Ctrl+K) listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Fetch real agent and group records for the global search palette
  const refreshGlobalSearchData = useCallback(async () => {
    if (isMock) return;
    try {
      const [agentsRes, groupsRes] = await Promise.all([
        fetch('/api/wazuh/agents').then((r) => r.json()),
        fetch('/api/wazuh/groups').then((r) => r.json()),
      ]);

      if (agentsRes.success && agentsRes.data?.agents) {
        setLiveAgents(agentsRes.data.agents);
      }
      if (groupsRes.success && groupsRes.data?.groups) {
        setLiveGroups(groupsRes.data.groups);
      }
    } catch {
      // Handled inside AgentList
    }
  }, [isMock]);

  useEffect(() => {
    refreshGlobalSearchData();
  }, [refreshGlobalSearchData]);

  const handleStatsChange = useCallback(
    (newStats: {
      total: number;
      active: number;
      disconnected: number;
      apiStatus: 'checking' | 'connected' | 'error';
      latencyMs?: number | null;
    }) => {
      if (!isMock) {
        setLiveStats(newStats);
        refreshGlobalSearchData();
      }
    },
    [isMock, refreshGlobalSearchData]
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#07090e] text-zinc-900 dark:text-zinc-100 flex flex-col font-sans selection:bg-[#e01e37]/30 transition-colors">

      {/* 1. Unified Wazuh Operations Console Header with Data Source Toggle */}
      <WazuhHeader
        totalAgents={currentStats.total}
        activeAgents={currentStats.active}
        disconnectedAgents={currentStats.disconnected}
        apiStatus={currentStats.apiStatus}
        apiLatencyMs={currentStats.latencyMs}
        dataMode={dataMode}
        onToggleDataMode={toggleDataMode}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenChangePassword={() => setIsPasswordModalOpen(true)}
      />

      {/* 2. Top-level Multi-Dimensional SOC Workspace Navigation */}
      <div className="border-b border-zinc-200 dark:border-[#1c2738] bg-zinc-50/70 dark:bg-[#07090e]/60">
        <div className="max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex items-center gap-1.5 overflow-x-auto py-2 text-xs font-mono">

            {/* Endpoints Fleet */}
            <button
              type="button"
              onClick={() => setActiveTab('agents')}
              className={`px-3 py-1.5 rounded-md font-medium transition cursor-pointer flex items-center gap-2 whitespace-nowrap ${activeTab === 'agents'
                  ? 'bg-zinc-900 text-white dark:bg-[#131924] dark:text-white shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-[#0d1117]'
                }`}
            >
              <span>Agents Fleet</span>
              <span className="px-1.5 py-0.2 rounded text-[10px] bg-zinc-200 dark:bg-[#1c2738] text-zinc-700 dark:text-zinc-300">
                {currentStats.total}
              </span>
            </button>

            {/* Vulnerabilities */}
            <button
              type="button"
              onClick={() => setActiveTab('vulnerabilities')}
              className={`px-3 py-1.5 rounded-md font-medium transition cursor-pointer flex items-center gap-2 whitespace-nowrap ${activeTab === 'vulnerabilities'
                  ? 'bg-zinc-900 text-white dark:bg-[#131924] dark:text-white shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-[#0d1117]'
                }`}
            >
              <span>Vulnerabilities</span>
              <span className="px-1.5 py-0.2 rounded text-[10px] bg-[#e01e37]/20 text-[#e01e37] font-bold">
                {MOCK_WAZUH_VULNERABILITIES.length} CVEs
              </span>
            </button>

            {/* Security Alerts */}
            <button
              type="button"
              onClick={() => setActiveTab('alerts')}
              className={`px-3 py-1.5 rounded-md font-medium transition cursor-pointer flex items-center gap-2 whitespace-nowrap ${activeTab === 'alerts'
                  ? 'bg-zinc-900 text-white dark:bg-[#131924] dark:text-white shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-[#0d1117]'
                }`}
            >
              <span>Security Events</span>
              <span className="px-1.5 py-0.2 rounded text-[10px] bg-purple-500/20 text-purple-400 font-bold">
                {MOCK_WAZUH_ALERTS.length} Alerts
              </span>
            </button>

            {/* MITRE ATT&CK */}
            <button
              type="button"
              onClick={() => setActiveTab('mitre')}
              className={`px-3 py-1.5 rounded-md font-medium transition cursor-pointer flex items-center gap-2 whitespace-nowrap ${activeTab === 'mitre'
                  ? 'bg-zinc-900 text-white dark:bg-[#131924] dark:text-white shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-[#0d1117]'
                }`}
            >
              <span>MITRE ATT&CK®</span>
              <span className="px-1.5 py-0.2 rounded text-[10px] bg-indigo-500/20 text-indigo-400 font-bold">
                {MOCK_MITRE_TACTICS.length} Tactics
              </span>
            </button>

            {/* File Integrity (FIM) */}
            <button
              type="button"
              onClick={() => setActiveTab('fim')}
              className={`px-3 py-1.5 rounded-md font-medium transition cursor-pointer flex items-center gap-2 whitespace-nowrap ${activeTab === 'fim'
                  ? 'bg-zinc-900 text-white dark:bg-[#131924] dark:text-white shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-[#0d1117]'
                }`}
            >
              <span>Integrity (FIM)</span>
              <span className="px-1.5 py-0.2 rounded text-[10px] bg-amber-500/20 text-amber-400 font-bold">
                {MOCK_FIM_EVENTS.length} Events
              </span>
            </button>

            {/* SCA / CIS Benchmarks */}
            <button
              type="button"
              onClick={() => setActiveTab('sca')}
              className={`px-3 py-1.5 rounded-md font-medium transition cursor-pointer flex items-center gap-2 whitespace-nowrap ${activeTab === 'sca'
                  ? 'bg-zinc-900 text-white dark:bg-[#131924] dark:text-white shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-[#0d1117]'
                }`}
            >
              <span>SCA (CIS)</span>
              <span className="px-1.5 py-0.2 rounded text-[10px] bg-emerald-500/20 text-emerald-400 font-bold">
                87.4%
              </span>
            </button>

            {/* Compliance */}
            <button
              type="button"
              onClick={() => setActiveTab('compliance')}
              className={`px-3 py-1.5 rounded-md font-medium transition cursor-pointer flex items-center gap-2 whitespace-nowrap ${activeTab === 'compliance'
                  ? 'bg-zinc-900 text-white dark:bg-[#131924] dark:text-white shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-[#0d1117]'
                }`}
            >
              <span>Compliance</span>
              <span className="px-1.5 py-0.2 rounded text-[10px] bg-sky-500/20 text-sky-400 font-bold">
                PCI / HIPAA
              </span>
            </button>

            {/* Syscollector Inventory */}
            <button
              type="button"
              onClick={() => setActiveTab('inventory')}
              className={`px-3 py-1.5 rounded-md font-medium transition cursor-pointer flex items-center gap-2 whitespace-nowrap ${activeTab === 'inventory'
                  ? 'bg-zinc-900 text-white dark:bg-[#131924] dark:text-white shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-[#0d1117]'
                }`}
            >
              <span>System Inventory</span>
              <span className="text-[10px] opacity-70">
                Ports & Processes
              </span>
            </button>

            {/* Cluster Health */}
            <button
              type="button"
              onClick={() => setActiveTab('cluster')}
              className={`px-3 py-1.5 rounded-md font-medium transition cursor-pointer flex items-center gap-2 whitespace-nowrap ${activeTab === 'cluster'
                  ? 'bg-zinc-900 text-white dark:bg-[#131924] dark:text-white shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-[#0d1117]'
                }`}
            >
              <span>Cluster & Health</span>
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            </button>

            {/* Config Groups */}
            <button
              type="button"
              onClick={() => setActiveTab('groups')}
              className={`px-3 py-1.5 rounded-md font-medium transition cursor-pointer flex items-center gap-2 whitespace-nowrap ${activeTab === 'groups'
                  ? 'bg-zinc-900 text-white dark:bg-[#131924] dark:text-white shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-[#0d1117]'
                }`}
            >
              <span>Config Groups</span>
              <span className="px-1.5 py-0.2 rounded text-[10px] bg-zinc-200 dark:bg-[#1c2738] text-zinc-700 dark:text-zinc-300">
                {currentGroups.length}
              </span>
            </button>
          </nav>
        </div>
      </div>

      {/* 3. Main High Density SOC Workspace */}
      <main className="flex-1 max-w-[1720px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5">
        {activeTab === 'agents' && (
          <AgentList
            onStatsChange={handleStatsChange}
            filterShortcut={filterShortcut}
            isMock={isMock}
          />
        )}

        {activeTab === 'vulnerabilities' && (
          <VulnerabilitiesView
            vulnerabilities={MOCK_WAZUH_VULNERABILITIES}
          />
        )}

        {activeTab === 'alerts' && (
          <AlertsView
            alerts={MOCK_WAZUH_ALERTS}
          />
        )}

        {activeTab === 'mitre' && (
          <MitreAttackView
            tactics={MOCK_MITRE_TACTICS}
          />
        )}

        {activeTab === 'fim' && (
          <FimView
            events={MOCK_FIM_EVENTS}
          />
        )}

        {activeTab === 'sca' && (
          <ScaView
            policies={MOCK_SCA_POLICIES}
            checks={MOCK_SCA_CHECKS}
          />
        )}

        {activeTab === 'compliance' && (
          <ComplianceView
            frameworks={MOCK_COMPLIANCE_FRAMEWORKS}
            requirements={MOCK_COMPLIANCE_REQUIREMENTS}
          />
        )}

        {activeTab === 'inventory' && (
          <InventoryView
            inventory={MOCK_SYSCOLLECTOR_INVENTORY}
          />
        )}

        {activeTab === 'cluster' && (
          <ClusterView
            health={MOCK_WAZUH_CLUSTER_STATUS}
          />
        )}

        {activeTab === 'groups' && (
          <GroupsList
            groups={currentGroups}
            isLoading={false}
            onRefresh={() => {
              if (!isMock) refreshGlobalSearchData();
            }}
          />
        )}
      </main>

      {/* 4. Global Search Palette (⌘K / Ctrl+K) */}
      <WazuhCommandPalette
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        agents={currentAgents}
        groups={currentGroups}
        onFilterGroup={() => {
          setActiveTab('agents');
          setFilterShortcut('all');
        }}
      />

      {/* 5. Manager Credentials Modal */}
      <ChangePasswordModal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
      />

      {/* 6. Minimalist SOC Footer */}
      <footer className="border-t border-zinc-200 dark:border-[#1c2738] bg-white/50 dark:bg-[#07090e]/80 py-3 mt-auto">
        <div className="max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-[10px] font-mono text-zinc-400">
          <div className="flex items-center gap-2">
            <span
              className={`h-1.5 w-1.5 rounded-full ${isMock ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
            />
            <span>
              {isMock
                ? 'Mode: Demo Fleet Simulation (All Wazuh Modules Active: Vulnerabilities, MITRE ATT&CK, FIM, SCA, PCI DSS, Syscollector)'
                : 'Mode: Connected to Live Wazuh API Gateway'}
            </span>
          </div>
          <div>
            Wazuh v4.14.8 &bull; OpenSearch Indexer 2.12 &bull; High Density Operations Console
          </div>
        </div>
      </footer>
    </div>
  );
}
