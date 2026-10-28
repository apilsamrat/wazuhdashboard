'use client';

import React, { useEffect, useState } from 'react';
import type { SocConsoleTab } from '@/app/page';

export interface WazuhNavigationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: SocConsoleTab;
  onSelectTab: (tab: SocConsoleTab) => void;
  stats: {
    total: number;
    active: number;
    disconnected: number;
  };
  groupCount: number;
  vulnerabilityCount: number;
  alertCount: number;
  tacticCount: number;
  fimCount: number;
  isMock: boolean;
}

interface NavItem {
  id: SocConsoleTab;
  label: string;
  category: 'fleet' | 'threats' | 'posture' | 'governance';
  description: string;
  badge: {
    text: string;
    variant: 'neutral' | 'danger' | 'purple' | 'indigo' | 'amber' | 'emerald' | 'sky';
  };
  icon: (active: boolean) => React.ReactNode;
}

export function WazuhNavigationDrawer({
  isOpen,
  onClose,
  activeTab,
  onSelectTab,
  stats,
  groupCount,
  vulnerabilityCount,
  alertCount,
  tacticCount,
  fimCount,
  isMock,
}: WazuhNavigationDrawerProps) {
  const [filterQuery, setFilterQuery] = useState('');

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Lock body scroll when drawer is open on mobile
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const navItems: NavItem[] = [
    // Fleet & Endpoints
    {
      id: 'agents',
      category: 'fleet',
      label: 'Agents',
      description: 'Connected workloads & telemetry',
      badge: {
        text: `${stats.total}`,
        variant: 'neutral',
      },
      icon: (active) => (
        <svg
          className={`w-4 h-4 ${active ? 'text-[#e01e37]' : 'text-zinc-500'}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
          />
        </svg>
      ),
    },
    {
      id: 'groups',
      category: 'fleet',
      label: 'Config Groups',
      description: 'Agent policies & agent.conf',
      badge: {
        text: `${groupCount} Groups`,
        variant: 'neutral',
      },
      icon: (active) => (
        <svg
          className={`w-4 h-4 ${active ? 'text-[#e01e37]' : 'text-zinc-500'}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
          />
        </svg>
      ),
    },
    {
      id: 'inventory',
      category: 'fleet',
      label: 'System Inventory',
      description: 'Ports, processes, packages & OS',
      badge: {
        text: 'Syscollector',
        variant: 'neutral',
      },
      icon: (active) => (
        <svg
          className={`w-4 h-4 ${active ? 'text-[#e01e37]' : 'text-zinc-500'}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z"
          />
        </svg>
      ),
    },

    // Threats & Intelligence
    {
      id: 'alerts',
      category: 'threats',
      label: 'Security Events',
      description: 'Real-time threat alerts & logs',
      badge: {
        text: `${alertCount} Alerts`,
        variant: 'purple',
      },
      icon: (active) => (
        <svg
          className={`w-4 h-4 ${active ? 'text-purple-400' : 'text-zinc-500'}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>
      ),
    },
    {
      id: 'mitre',
      category: 'threats',
      label: 'MITRE ATT&CK®',
      description: 'Adversary tactics & techniques',
      badge: {
        text: `${tacticCount} Tactics`,
        variant: 'indigo',
      },
      icon: (active) => (
        <svg
          className={`w-4 h-4 ${active ? 'text-indigo-400' : 'text-zinc-500'}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M13 10V3L4 14h7v7l9-11h-7z"
          />
        </svg>
      ),
    },

    // Posture & Vulnerability
    {
      id: 'vulnerabilities',
      category: 'posture',
      label: 'Vulnerabilities',
      description: 'CVEs, CVSS scoring & remediation',
      badge: {
        text: `${vulnerabilityCount} CVEs`,
        variant: 'danger',
      },
      icon: (active) => (
        <svg
          className={`w-4 h-4 ${active ? 'text-[#e01e37]' : 'text-zinc-500'}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
        </svg>
      ),
    },
    {
      id: 'fim',
      category: 'posture',
      label: 'Integrity (FIM)',
      description: 'File changes, checksums & syscheck',
      badge: {
        text: `${fimCount} Events`,
        variant: 'amber',
      },
      icon: (active) => (
        <svg
          className={`w-4 h-4 ${active ? 'text-amber-400' : 'text-zinc-500'}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
      ),
    },
    {
      id: 'sca',
      category: 'posture',
      label: 'SCA (CIS)',
      description: 'Security Configuration Assessment',
      badge: {
        text: '87.4%',
        variant: 'emerald',
      },
      icon: (active) => (
        <svg
          className={`w-4 h-4 ${active ? 'text-emerald-400' : 'text-zinc-500'}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
          />
        </svg>
      ),
    },

    // Governance & Nodes
    {
      id: 'compliance',
      category: 'governance',
      label: 'Compliance',
      description: 'PCI DSS, HIPAA, NIST & GDPR',
      badge: {
        text: 'PCI/HIPAA',
        variant: 'sky',
      },
      icon: (active) => (
        <svg
          className={`w-4 h-4 ${active ? 'text-sky-400' : 'text-zinc-500'}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
          />
        </svg>
      ),
    },
    {
      id: 'cluster',
      category: 'governance',
      label: 'Cluster & Health',
      description: 'Manager daemons & node synchronization',
      badge: {
        text: 'Healthy',
        variant: 'emerald',
      },
      icon: (active) => (
        <svg
          className={`w-4 h-4 ${active ? 'text-emerald-400' : 'text-zinc-500'}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M13 10V3L4 14h7v7l9-11h-7z"
          />
        </svg>
      ),
    },
  ];

  const filteredItems = navItems.filter(
    (item) =>
      item.label.toLowerCase().includes(filterQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(filterQuery.toLowerCase())
  );

  const categories = [
    { id: 'fleet', title: 'Fleet & Endpoints' },
    { id: 'threats', title: 'Threat Intelligence' },
    { id: 'posture', title: 'Posture & Vulnerability' },
    { id: 'governance', title: 'Governance & Nodes' },
  ];

  const getBadgeStyle = (variant: NavItem['badge']['variant']) => {
    switch (variant) {
      case 'danger':
        return 'bg-[#e01e37]/15 text-[#e01e37] border border-[#e01e37]/30';
      case 'purple':
        return 'bg-purple-500/15 text-purple-400 border border-purple-500/30';
      case 'indigo':
        return 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30';
      case 'amber':
        return 'bg-amber-500/15 text-amber-400 border border-amber-500/30';
      case 'emerald':
        return 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30';
      case 'sky':
        return 'bg-sky-500/15 text-sky-400 border border-sky-500/30';
      case 'neutral':
      default:
        return 'bg-zinc-200 dark:bg-[#1c2738] text-zinc-700 dark:text-zinc-300 border border-zinc-300/40 dark:border-zinc-700/40';
    }
  };

  const handleSelect = (tab: SocConsoleTab) => {
    onSelectTab(tab);
    onClose();
  };

  return (
    <>
      {/* Backdrop overlay */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-black/60 backdrop-blur-xs transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Drawer panel */}
      <aside
        id="wazuh-navigation-drawer"
        role="dialog"
        aria-label="Navigation Drawer"
        aria-modal="true"
        className={`fixed inset-y-0 left-0 z-50 w-84 max-w-[85vw] bg-white dark:bg-[#07090e] border-r border-zinc-200 dark:border-[#1c2738] shadow-2xl flex flex-col transform transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Drawer Header */}
        <div className="h-14 px-4 border-b border-zinc-200 dark:border-[#1c2738] flex items-center justify-between shrink-0 bg-zinc-50/50 dark:bg-[#0d1117]/50">
          <div className="flex items-center gap-2.5">
            {/* Geometric Shield Icon */}
            <div className="relative flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-[#e01e37] to-[#780000] p-0.5 shadow-sm shadow-[#e01e37]/20">
              <div className="w-full h-full bg-[#07090e] rounded-[5px] flex items-center justify-center">
                <svg
                  className="w-3.5 h-3.5 text-[#e01e37]"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M12 1.5L3.5 5.2V11.2C3.5 16.5 7.1 21.4 12 22.5C16.9 21.4 20.5 16.5 20.5 11.2V5.2L12 1.5ZM12 4.1L18.5 7V11.2C18.5 15.3 15.7 19.1 12 20.1C8.3 19.1 5.5 15.3 5.5 11.2V7L12 4.1Z" />
                  <path d="M12 6.5L8 10H11V16H13V10H16L12 6.5Z" />
                </svg>
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-xs font-black tracking-wider text-zinc-900 dark:text-zinc-100 uppercase">
                  WAZUH
                </span>
                <span className="px-1.5 py-0.2 rounded text-[8px] font-mono font-bold uppercase bg-[#e01e37]/15 text-[#e01e37] border border-[#e01e37]/30">
                  SOC
                </span>
              </div>
              <span className="text-[10px] text-zinc-400 font-mono">
                Console Navigation
              </span>
            </div>
          </div>

          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation drawer"
            className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-[#131924] border border-transparent hover:border-zinc-200 dark:hover:border-[#1c2738] transition cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Quick Filter Search Input */}
        <div className="p-3 border-b border-zinc-200 dark:border-[#1c2738] bg-zinc-50/30 dark:bg-[#07090e]">
          <div className="relative">
            <svg
              className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-zinc-400 pointer-events-none"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Filter console modules..."
              className="w-full pl-8 pr-3 py-1.5 text-xs font-mono rounded-md bg-white dark:bg-[#0d1117] border border-zinc-200 dark:border-[#1c2738] text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:border-[#e01e37] transition"
            />
            {filterQuery && (
              <button
                type="button"
                onClick={() => setFilterQuery('')}
                className="absolute right-2 top-2 text-xs text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Navigation Categories and Items */}
        <div className="flex-1 overflow-y-auto px-2 py-3 space-y-4 font-mono text-xs">
          {categories.map((cat) => {
            const items = filteredItems.filter((i) => i.category === cat.id);
            if (items.length === 0) return null;

            return (
              <div key={cat.id} className="space-y-1">
                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                  {cat.title}
                </div>

                <div className="space-y-0.5">
                  {items.map((item) => {
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelect(item.id)}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-left transition cursor-pointer group ${
                          isActive
                            ? 'bg-zinc-100 dark:bg-[#131924] text-zinc-900 dark:text-white border-l-2 border-[#e01e37] shadow-xs'
                            : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100/70 dark:hover:bg-[#0d1117] border-l-2 border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`p-1 rounded-md ${
                            isActive ? 'bg-[#e01e37]/10' : 'group-hover:bg-zinc-200/50 dark:group-hover:bg-[#1c2738]'
                          } transition`}>
                            {item.icon(isActive)}
                          </div>
                          <div className="truncate">
                            <div className="font-semibold text-xs leading-none truncate">
                              {item.label}
                            </div>
                            <div className="text-[10px] text-zinc-400 dark:text-zinc-500 truncate mt-0.5 font-normal">
                              {item.description}
                            </div>
                          </div>
                        </div>

                        <span
                          className={`ml-2 shrink-0 px-1.5 py-0.5 rounded text-[10px] font-semibold tabular-nums leading-none ${getBadgeStyle(
                            item.badge.variant
                          )}`}
                        >
                          {item.badge.text}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {filteredItems.length === 0 && (
            <div className="px-4 py-8 text-center text-xs text-zinc-400 font-mono">
              No modules match &quot;{filterQuery}&quot;
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="p-3 border-t border-zinc-200 dark:border-[#1c2738] bg-zinc-50/70 dark:bg-[#0d1117] shrink-0 font-mono">
          <div className="flex items-center justify-between text-[11px] mb-2">
            <span className="text-zinc-400">Data Source:</span>
            <span
              className={`font-semibold ${
                isMock ? 'text-amber-500' : 'text-emerald-500'
              }`}
            >
              {isMock ? 'Mock Simulation' : 'Live Gateway'}
            </span>
          </div>

          <div className="flex items-center justify-between text-[11px] mb-2 text-zinc-500 dark:text-zinc-400">
            <span>Agents Online:</span>
            <span className="font-bold tabular-nums text-zinc-900 dark:text-zinc-200">
              {stats.active} / {stats.total}
            </span>
          </div>

          <div className="pt-2 border-t border-zinc-200 dark:border-[#1c2738] flex items-center justify-between text-[10px] text-zinc-400">
            <span>Shortcut:</span>
            <span className="px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-[#131924] font-mono">
              Esc / ⌘B
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}
