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
import { WazuhNavigationDrawer } from '@/components/wazuh/WazuhNavigationDrawer';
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

  // Agents state
  const [liveAgents, setLiveAgents] = useState<WazuhAgent[]>([]);
  const [liveGroups, setLiveGroups] = useState<WazuhGroup[]>([]);

  // Dialog, drawer & search state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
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

  // Global key combination listeners: ⌘K / Ctrl+K (search), ⌘B / Ctrl+B (drawer), [ (drawer)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setIsDrawerOpen((prev) => !prev);
      }
      if (e.key === '[' && !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) {
        e.preventDefault();
        setIsDrawerOpen((prev) => !prev);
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

  const activeTabMeta: Record<
    SocConsoleTab,
    { label: string; badge: string; badgeColor: string; icon: React.ReactNode }
  > = {
    agents: {
      label: 'Agents',
      badge: `${currentStats.total} Total`,
      badgeColor: 'bg-zinc-200 dark:bg-[#1c2738] text-zinc-700 dark:text-zinc-300',
      icon: (
        <svg className="w-3.5 h-3.5 text-[#e01e37]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      ),
    },
    vulnerabilities: {
      label: 'Vulnerabilities',
      badge: `${MOCK_WAZUH_VULNERABILITIES.length} CVEs`,
      badgeColor: 'bg-[#e01e37]/15 text-[#e01e37]',
      icon: (
        <svg className="w-3.5 h-3.5 text-[#e01e37]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      ),
    },
    alerts: {
      label: 'Security Events',
      badge: `${MOCK_WAZUH_ALERTS.length} Alerts`,
      badgeColor: 'bg-purple-500/15 text-purple-400',
      icon: (
        <svg className="w-3.5 h-3.5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
      ),
    },
    mitre: {
      label: 'MITRE ATT&CK®',
      badge: `${MOCK_MITRE_TACTICS.length} Tactics`,
      badgeColor: 'bg-indigo-500/15 text-indigo-400',
      icon: (
        <svg className="w-3.5 h-3.5 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      ),
    },
    fim: {
      label: 'Integrity (FIM)',
      badge: `${MOCK_FIM_EVENTS.length} Events`,
      badgeColor: 'bg-amber-500/15 text-amber-400',
      icon: (
        <svg className="w-3.5 h-3.5 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
    },
    sca: {
      label: 'SCA (CIS)',
      badge: '87.4%',
      badgeColor: 'bg-emerald-500/15 text-emerald-400',
      icon: (
        <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      ),
    },
    compliance: {
      label: 'Compliance',
      badge: 'PCI / HIPAA',
      badgeColor: 'bg-sky-500/15 text-sky-400',
      icon: (
        <svg className="w-3.5 h-3.5 text-sky-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
        </svg>
      ),
    },
    inventory: {
      label: 'System Inventory',
      badge: 'Ports & Processes',
      badgeColor: 'bg-zinc-200 dark:bg-[#1c2738] text-zinc-700 dark:text-zinc-300',
      icon: (
        <svg className="w-3.5 h-3.5 text-[#e01e37]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
        </svg>
      ),
    },
    cluster: {
      label: 'Cluster & Health',
      badge: 'Healthy',
      badgeColor: 'bg-emerald-500/15 text-emerald-400',
      icon: (
        <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      ),
    },
    groups: {
      label: 'Config Groups',
      badge: `${currentGroups.length} Groups`,
      badgeColor: 'bg-zinc-200 dark:bg-[#1c2738] text-zinc-700 dark:text-zinc-300',
      icon: (
        <svg className="w-3.5 h-3.5 text-[#e01e37]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      ),
    },
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#07090e] text-zinc-900 dark:text-zinc-100 flex flex-col font-sans selection:bg-[#e01e37]/30 transition-colors">

      {/* 1. Unified Wazuh Operations Console Header with Data Source Toggle & Drawer Toggle */}
      <WazuhHeader
        onToggleDrawer={() => setIsDrawerOpen((prev) => !prev)}
        isDrawerOpen={isDrawerOpen}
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

      {/* 2. Left Slide-Out Navigation Drawer */}
      <WazuhNavigationDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeTab={activeTab}
        onSelectTab={(tab) => setActiveTab(tab)}
        stats={{
          total: currentStats.total,
          active: currentStats.active,
          disconnected: currentStats.disconnected,
        }}
        groupCount={currentGroups.length}
        vulnerabilityCount={MOCK_WAZUH_VULNERABILITIES.length}
        alertCount={MOCK_WAZUH_ALERTS.length}
        tacticCount={MOCK_MITRE_TACTICS.length}
        fimCount={MOCK_FIM_EVENTS.length}
        isMock={isMock}
      />

      {/* 3. Compact SOC Workspace Context & Breadcrumb Bar */}
      <div className="border-b border-zinc-200 dark:border-[#1c2738] bg-zinc-50/70 dark:bg-[#07090e]/60">
        <div className="max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between text-xs font-mono">
          <div className="flex items-center gap-2">
            <span className="text-zinc-400">SOC Console</span>
            <span className="text-zinc-300 dark:text-[#1c2738]">/</span>
            <span className="p-1 rounded bg-white dark:bg-[#0d1117] border border-zinc-200 dark:border-[#1c2738]">
              {activeTabMeta[activeTab].icon}
            </span>
            <span className="font-bold text-zinc-900 dark:text-zinc-100">
              {activeTabMeta[activeTab].label}
            </span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${activeTabMeta[activeTab].badgeColor}`}>
              {activeTabMeta[activeTab].badge}
            </span>
          </div>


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
                ? 'Mode: Mock Data (All Wazuh Modules Active: Vulnerabilities, MITRE ATT&CK, FIM, SCA, PCI DSS, Syscollector)'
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
