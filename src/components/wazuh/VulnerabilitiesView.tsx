'use client';

import React, { useState, useMemo } from 'react';
import type { WazuhVulnerability, VulnerabilitySeverity } from '@/lib/wazuh/types/vulnerabilities';

interface VulnerabilitiesViewProps {
  vulnerabilities: WazuhVulnerability[];
  isLoading?: boolean;
}

export function VulnerabilitiesView({ vulnerabilities, isLoading = false }: VulnerabilitiesViewProps) {
  const [selectedSeverity, setSelectedSeverity] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCve, setExpandedCve] = useState<string | null>(null);

  // Compute severity statistics
  const stats = useMemo(() => {
    return {
      total: vulnerabilities.length,
      critical: vulnerabilities.filter((v) => v.severity === 'Critical').length,
      high: vulnerabilities.filter((v) => v.severity === 'High').length,
      medium: vulnerabilities.filter((v) => v.severity === 'Medium').length,
      low: vulnerabilities.filter((v) => v.severity === 'Low').length,
    };
  }, [vulnerabilities]);

  // Filtered list
  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return vulnerabilities.filter((v) => {
      const matchesSeverity = selectedSeverity === 'all' || v.severity.toLowerCase() === selectedSeverity.toLowerCase();
      const matchesSearch =
        q === '' ||
        v.cve.toLowerCase().includes(q) ||
        v.title.toLowerCase().includes(q) ||
        v.package_name.toLowerCase().includes(q) ||
        v.agent_name.toLowerCase().includes(q);
      return matchesSeverity && matchesSearch;
    });
  }, [vulnerabilities, selectedSeverity, searchQuery]);

  const getSeverityBadge = (severity: VulnerabilitySeverity) => {
    switch (severity) {
      case 'Critical':
        return (
          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[#e01e37]/20 text-[#e01e37] border border-[#e01e37]/40 flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-[#e01e37] animate-pulse" />
            CRITICAL
          </span>
        );
      case 'High':
        return (
          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/15 text-amber-500 border border-amber-500/30">
            HIGH
          </span>
        );
      case 'Medium':
        return (
          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-medium bg-sky-500/15 text-sky-400 border border-sky-500/30">
            MEDIUM
          </span>
        );
      default:
        return (
          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-zinc-500/15 text-zinc-400 border border-zinc-500/30">
            LOW
          </span>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. Vulnerability KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div
          onClick={() => setSelectedSeverity('all')}
          className={`p-3 rounded-lg bg-white dark:bg-[#0d1117] border cursor-pointer transition ${selectedSeverity === 'all' ? 'border-[#e01e37]' : 'border-zinc-200 dark:border-[#1c2738]'
            }`}
        >
          <span className="text-[10px] font-mono text-zinc-400 uppercase">Total CVEs</span>
          <div className="mt-1 font-mono text-2xl font-bold text-zinc-900 dark:text-white">
            {isLoading ? '...' : stats.total}
          </div>
        </div>

        <div
          onClick={() => setSelectedSeverity('critical')}
          className={`p-3 rounded-lg bg-white dark:bg-[#0d1117] border cursor-pointer transition ${selectedSeverity === 'critical' ? 'border-[#e01e37]' : 'border-zinc-200 dark:border-[#1c2738]'
            }`}
        >
          <span className="text-[10px] font-mono text-[#e01e37] uppercase font-semibold">Critical (CVSS 9.0+)</span>
          <div className="mt-1 font-mono text-2xl font-bold text-[#e01e37]">
            {isLoading ? '...' : stats.critical}
          </div>
        </div>

        <div
          onClick={() => setSelectedSeverity('high')}
          className={`p-3 rounded-lg bg-white dark:bg-[#0d1117] border cursor-pointer transition ${selectedSeverity === 'high' ? 'border-amber-500' : 'border-zinc-200 dark:border-[#1c2738]'
            }`}
        >
          <span className="text-[10px] font-mono text-amber-500 uppercase font-semibold">High (CVSS 7.0+)</span>
          <div className="mt-1 font-mono text-2xl font-bold text-amber-500">
            {isLoading ? '...' : stats.high}
          </div>
        </div>

        <div
          onClick={() => setSelectedSeverity('medium')}
          className={`p-3 rounded-lg bg-white dark:bg-[#0d1117] border cursor-pointer transition ${selectedSeverity === 'medium' ? 'border-sky-500' : 'border-zinc-200 dark:border-[#1c2738]'
            }`}
        >
          <span className="text-[10px] font-mono text-sky-400 uppercase font-semibold">Medium</span>
          <div className="mt-1 font-mono text-2xl font-bold text-sky-400">
            {isLoading ? '...' : stats.medium}
          </div>
        </div>

        <div
          onClick={() => setSelectedSeverity('low')}
          className={`p-3 rounded-lg bg-white dark:bg-[#0d1117] border cursor-pointer transition ${selectedSeverity === 'low' ? 'border-zinc-400' : 'border-zinc-200 dark:border-[#1c2738]'
            }`}
        >
          <span className="text-[10px] font-mono text-zinc-400 uppercase font-semibold">Low</span>
          <div className="mt-1 font-mono text-2xl font-bold text-zinc-400">
            {isLoading ? '...' : stats.low}
          </div>
        </div>
      </div>

      {/* 2. Controls & Search */}
      <div className="p-3 rounded-lg bg-white dark:bg-[#0d1117] border border-zinc-200 dark:border-[#1c2738] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 font-mono text-xs">
          <span className="text-[10px] uppercase text-zinc-400 mr-1">Severity:</span>
          {['all', 'critical', 'high', 'medium', 'low'].map((sev) => (
            <button
              key={sev}
              type="button"
              onClick={() => setSelectedSeverity(sev)}
              className={`px-2.5 py-1 rounded text-xs font-mono font-medium transition cursor-pointer capitalize ${selectedSeverity === sev
                  ? 'bg-[#e01e37] text-white'
                  : 'bg-zinc-100 dark:bg-[#131924] text-zinc-600 dark:text-zinc-400 hover:text-white'
                }`}
            >
              {sev}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <input
            type="text"
            placeholder="Search CVE, package, agent..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-3 py-1.5 text-xs font-mono bg-zinc-50 dark:bg-[#07090e] border border-zinc-200 dark:border-[#1c2738] rounded-md text-zinc-900 dark:text-white placeholder-zinc-500 focus:outline-none focus:border-[#e01e37]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-zinc-400 hover:text-white cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* 3. High Density Vulnerabilities Table */}
      <div className="rounded-lg border border-zinc-200 dark:border-[#1c2738] bg-white dark:bg-[#0d1117] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-12 px-4 text-center font-mono">
            <p className="text-xs text-zinc-500">No vulnerabilities match the current filter.</p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-[#1c2738] bg-zinc-50 dark:bg-[#07090e] text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                <th className="py-2.5 px-3">CVE ID</th>
                <th className="py-2.5 px-3">Severity</th>
                <th className="py-2.5 px-3">CVSS</th>
                <th className="py-2.5 px-3">Vulnerability Title</th>
                <th className="py-2.5 px-3">Affected Agent</th>
                <th className="py-2.5 px-3">Package & Version</th>
                <th className="py-2.5 px-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-[#1c2738] text-xs">
              {filtered.map((vuln) => (
                <React.Fragment key={vuln.id}>
                  <tr
                    onClick={() => setExpandedCve(expandedCve === vuln.cve ? null : vuln.cve)}
                    className="hover:bg-zinc-50 dark:hover:bg-[#131924]/60 transition cursor-pointer"
                  >
                    <td className="py-2.5 px-3 font-mono font-bold text-[#e01e37] whitespace-nowrap">
                      {vuln.cve}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {getSeverityBadge(vuln.severity)}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-xs font-semibold tabular-nums text-zinc-800 dark:text-zinc-200 whitespace-nowrap">
                      {vuln.cvss3_score.toFixed(1)}
                    </td>
                    <td className="py-2.5 px-3 text-zinc-900 dark:text-zinc-100 max-w-md truncate">
                      {vuln.title}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-zinc-600 dark:text-zinc-300 whitespace-nowrap">
                      <span className="text-[10px] text-zinc-500 mr-1">#{vuln.agent_id}</span>
                      {vuln.agent_name}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                      <span className="font-semibold text-zinc-800 dark:text-zinc-200">{vuln.package_name}</span> ({vuln.package_version})
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <span className="text-[10px] font-mono text-[#e01e37] hover:underline">
                        {expandedCve === vuln.cve ? '▲ Collapse' : '▼ Remediate'}
                      </span>
                    </td>
                  </tr>

                  {/* Expandable Remediation Drawer */}
                  {expandedCve === vuln.cve && (
                    <tr className="bg-zinc-100/50 dark:bg-[#07090e]/80">
                      <td colSpan={7} className="p-3 text-xs font-mono space-y-1.5 border-b border-zinc-200 dark:border-[#1c2738]">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] uppercase font-bold text-zinc-400">Published:</span>
                          <span className="text-zinc-300">{vuln.published}</span>
                          <span className="text-zinc-500">&bull;</span>
                          <span className="text-[10px] uppercase font-bold text-zinc-400">Detected:</span>
                          <span className="text-zinc-300">{vuln.detected_at}</span>
                        </div>
                        {vuln.remediation && (
                          <div className="p-2 rounded bg-zinc-200 dark:bg-[#131924] border border-zinc-300 dark:border-[#1c2738] text-[11px] text-emerald-600 dark:text-emerald-400">
                            <strong>Remediation:</strong> {vuln.remediation}
                          </div>
                        )}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
