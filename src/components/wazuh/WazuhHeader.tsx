'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

export interface WazuhHeaderProps {
  onToggleDrawer?: () => void;
  isDrawerOpen?: boolean;
  totalAgents?: number;
  activeAgents?: number;
  disconnectedAgents?: number;
  apiStatus: 'checking' | 'connected' | 'error';
  apiLatencyMs?: number | null;
  dataMode?: 'live' | 'mock';
  onToggleDataMode?: () => void;
  onOpenSearch: () => void;
  onOpenChangePassword: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export function WazuhHeader({
  onToggleDrawer,
  isDrawerOpen = false,
  totalAgents,
  activeAgents,
  disconnectedAgents,
  apiStatus,
  apiLatencyMs,
  dataMode = 'live',
  onToggleDataMode,
  onOpenSearch,
  onOpenChangePassword,
  onRefresh,
  isRefreshing = false,
}: WazuhHeaderProps) {
  const [isMac, setIsMac] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsMac(/(Mac|iPhone|iPod|iPad)/i.test(navigator.platform || navigator.userAgent));
    }
  }, []);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-200 dark:border-[#1c2738] bg-white/95 dark:bg-[#07090e]/95 backdrop-blur-md transition-colors">
      <div className="max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">

        {/* Left: Wazuh Branding with Geometric Shield */}
        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          {/* Drawer Toggle Button */}
          {onToggleDrawer && (
            <button
              type="button"
              onClick={onToggleDrawer}
              aria-label={isDrawerOpen ? 'Close navigation drawer' : 'Open navigation drawer'}
              title={isDrawerOpen ? 'Close Drawer (Esc or ⌘B)' : 'Open SOC Modules (⌘B)'}
              className={`p-2 rounded-lg border transition cursor-pointer flex items-center justify-center shrink-0 ${isDrawerOpen
                  ? 'bg-[#e01e37]/10 text-[#e01e37] border-[#e01e37]/40'
                  : 'text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-[#131924] border-zinc-200 dark:border-[#1c2738]'
                }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          )}

          <Link href="/" className="flex items-center gap-2.5 group cursor-pointer select-none">
            {/* Geometric Shield Icon */}
            <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-[#e01e37] to-[#780000] p-0.5 shadow-sm shadow-[#e01e37]/20 group-hover:scale-105 transition-transform">
              <div className="w-full h-full bg-[#07090e] rounded-[6px] flex items-center justify-center">
                <svg
                  className="w-4 h-4 text-[#e01e37]"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M12 1.5L3.5 5.2V11.2C3.5 16.5 7.1 21.4 12 22.5C16.9 21.4 20.5 16.5 20.5 11.2V5.2L12 1.5ZM12 4.1L18.5 7V11.2C18.5 15.3 15.7 19.1 12 20.1C8.3 19.1 5.5 15.3 5.5 11.2V7L12 4.1Z" />
                  <path d="M12 6.5L8 10H11V16H13V10H16L12 6.5Z" />
                </svg>
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-black tracking-[0.18em] text-zinc-900 dark:text-zinc-100 uppercase">
                  WAZUH
                </span>
                <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold uppercase tracking-wider bg-[#e01e37]/15 text-[#e01e37] border border-[#e01e37]/30">
                  SOC
                </span>
              </div>
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono tracking-tight block">
                Operations Console
              </span>
            </div>
          </Link>

          {/* Data Mode Switcher (Live Gateway vs Mock Data) */}
          {onToggleDataMode && (
            <button
              type="button"
              onClick={onToggleDataMode}
              title="Click to toggle between Live Wazuh Gateway and Mock Data"
              className={`flex items-center gap-2 px-2.5 py-1 rounded-md border text-[11px] font-mono cursor-pointer transition select-none ${dataMode === 'mock'
                ? 'bg-amber-500/15 text-amber-500 border-amber-500/40 hover:bg-amber-500/25 shadow-xs'
                : 'bg-zinc-100 dark:bg-[#0d1117] border-zinc-200 dark:border-[#1c2738] text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-[#2a3a52]'
                }`}
            >
              {dataMode === 'mock' ? (
                <>
                  <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                  <span className="font-semibold">Mock Data</span>
                  <span className="text-[10px] px-1 py-0.2 rounded bg-amber-500/25 text-amber-400 uppercase font-bold">
                    MOCK
                  </span>
                  <span className="text-[10px] text-zinc-400 font-normal hidden sm:inline">⇄ Switch</span>
                </>
              ) : (
                <>
                  {apiStatus === 'connected' ? (
                    <>
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                      </span>
                      <span className="text-emerald-700 dark:text-emerald-400 font-medium">Live Gateway</span>
                      {typeof apiLatencyMs === 'number' && (
                        <span className="text-zinc-400 dark:text-zinc-500 text-[10px]">({apiLatencyMs}ms)</span>
                      )}
                    </>
                  ) : apiStatus === 'checking' ? (
                    <>
                      <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                      <span className="text-amber-700 dark:text-amber-400 font-medium">Verifying API...</span>
                    </>
                  ) : (
                    <>
                      <span className="h-2 w-2 rounded-full bg-rose-500" />
                      <span className="text-rose-700 dark:text-rose-400 font-medium">Gateway Offline</span>
                    </>
                  )}
                  <span className="text-[10px] px-1 py-0.2 rounded bg-zinc-200 dark:bg-[#131924] text-zinc-500 uppercase font-bold">
                    LIVE
                  </span>
                  <span className="text-[10px] text-zinc-400 font-normal hidden sm:inline">⇄ Switch</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Center: Live Real Counts Telemetry */}
        <div className="hidden lg:flex items-center gap-6 px-4 py-1 rounded-lg bg-zinc-50 dark:bg-[#0d1117]/80 border border-zinc-200/80 dark:border-[#1c2738] text-[11px] font-mono">
          <div className="flex items-center gap-2">
            <span className="text-zinc-500 dark:text-zinc-400 uppercase text-[10px] font-semibold">Total Agents</span>
            <span className="font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
              {totalAgents !== undefined ? totalAgents : '—'}
            </span>
          </div>
          <div className="h-3 w-px bg-zinc-300 dark:bg-[#1c2738]" />
          <div className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span className="text-zinc-500 dark:text-zinc-400 uppercase text-[10px] font-semibold">Active</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {activeAgents !== undefined ? activeAgents : '—'}
            </span>
          </div>
          <div className="h-3 w-px bg-zinc-300 dark:bg-[#1c2738]" />
          <div className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
            <span className="text-zinc-500 dark:text-zinc-400 uppercase text-[10px] font-semibold">Disconnected</span>
            <span className="font-bold text-rose-600 dark:text-rose-400 tabular-nums">
              {disconnectedAgents !== undefined ? disconnectedAgents : '—'}
            </span>
          </div>
        </div>

        {/* Right: Global Search & Control Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Global Search Trigger (⌘K / Ctrl+K) */}
          <button
            type="button"
            onClick={onOpenSearch}
            className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200/80 dark:bg-[#0d1117] dark:hover:bg-[#131924] border border-zinc-200 dark:border-[#1c2738] text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 transition cursor-pointer"
            title="Global Search"
          >
            <svg className="w-3.5 h-3.5 text-[#e01e37]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <span className="hidden sm:inline text-[11px] font-sans">Search agents, CVEs...</span>
            <kbd className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono rounded bg-white dark:bg-[#131924] text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-[#1c2738]">
              {isMac ? '⌘K' : 'Ctrl+K'}
            </kbd>
          </button>

          {/* Refresh Button */}
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              title="Refresh Agents Data"
              className="p-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-[#0d1117] dark:hover:bg-[#131924] border border-zinc-200 dark:border-[#1c2738] text-zinc-600 dark:text-zinc-300 transition cursor-pointer disabled:opacity-50"
            >
              <svg
                className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#e01e37]' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          )}

          {/* Change Password Modal Trigger */}
          <button
            type="button"
            onClick={onOpenChangePassword}
            title="Change Wazuh Manager Password"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-[#0d1117] dark:hover:bg-[#131924] border border-zinc-200 dark:border-[#1c2738] text-[11px] font-mono text-zinc-700 dark:text-zinc-300 transition cursor-pointer"
          >
            <svg className="w-3.5 h-3.5 text-zinc-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            <span className="hidden md:inline">Password</span>
          </button>

          {/* Theme Toggle (Dark / Light) */}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
