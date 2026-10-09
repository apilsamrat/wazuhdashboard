'use client';

import React, { useState, useMemo } from 'react';
import type { ComplianceFrameworkSummary, ComplianceRequirement } from '@/lib/wazuh/types/compliance';

interface ComplianceViewProps {
  frameworks: ComplianceFrameworkSummary[];
  requirements: ComplianceRequirement[];
}

export function ComplianceView({ frameworks, requirements }: ComplianceViewProps) {
  const [selectedFramework, setSelectedFramework] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredRequirements = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return requirements.filter((r) => {
      const matchesFramework = selectedFramework === 'all' || r.framework === selectedFramework;
      const matchesSearch =
        q === '' ||
        r.id.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q);
      return matchesFramework && matchesSearch;
    });
  }, [requirements, selectedFramework, searchQuery]);

  return (
    <div className="space-y-4 font-mono">
      {/* 1. Framework Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {frameworks.map((fw) => {
          const isSelected = selectedFramework === fw.framework;
          return (
            <div
              key={fw.framework}
              onClick={() => setSelectedFramework(isSelected ? 'all' : fw.framework)}
              className={`p-4 rounded-lg bg-white dark:bg-[#0d1117] border cursor-pointer transition space-y-2 ${
                isSelected
                  ? 'border-[#e01e37] shadow-sm shadow-[#e01e37]/15'
                  : 'border-zinc-200 dark:border-[#1c2738] hover:border-zinc-300 dark:hover:border-[#2a3a52]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-zinc-400 uppercase font-semibold">Regulatory Standard</span>
                <span
                  className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                    fw.score >= 90
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-amber-500/15 text-amber-500'
                  }`}
                >
                  {fw.score.toFixed(1)}% COMPLIANT
                </span>
              </div>
              <div className="text-sm font-bold text-zinc-900 dark:text-white">
                {fw.display_name}
              </div>
              <div className="pt-2 border-t border-zinc-200 dark:border-[#1c2738] flex items-center justify-between text-[11px]">
                <span className="text-emerald-500 font-bold">{fw.passed_controls} Pass</span>
                <span className="text-rose-500 font-bold">{fw.failed_controls} Fail</span>
                <span className="text-zinc-500">{fw.total_controls} Total</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* 2. Controls & Search */}
      <div className="p-3 rounded-lg bg-white dark:bg-[#0d1117] border border-zinc-200 dark:border-[#1c2738] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <span className="text-[10px] uppercase text-zinc-400 mr-1">Framework:</span>
          {['all', 'PCI_DSS', 'HIPAA', 'NIST_800_53', 'GDPR'].map((fw) => (
            <button
              key={fw}
              type="button"
              onClick={() => setSelectedFramework(fw)}
              className={`px-2.5 py-1 rounded text-xs font-medium transition cursor-pointer ${
                selectedFramework === fw
                  ? 'bg-[#e01e37] text-white'
                  : 'bg-zinc-100 dark:bg-[#131924] text-zinc-600 dark:text-zinc-400 hover:text-white'
              }`}
            >
              {fw === 'all' ? 'All Frameworks' : fw.replace('_', ' ')}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder="Search requirement, control ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-3 py-1.5 text-xs bg-zinc-50 dark:bg-[#07090e] border border-zinc-200 dark:border-[#1c2738] rounded-md text-zinc-900 dark:text-white placeholder-zinc-500 focus:outline-none focus:border-[#e01e37]"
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

      {/* 3. Compliance Requirements Table */}
      <div className="rounded-lg border border-zinc-200 dark:border-[#1c2738] bg-white dark:bg-[#0d1117] overflow-hidden">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-[#1c2738] bg-zinc-50 dark:bg-[#07090e] text-[10px] uppercase tracking-wider text-zinc-400">
              <th className="py-2.5 px-3">Control ID</th>
              <th className="py-2.5 px-3">Framework</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3">Requirement Title</th>
              <th className="py-2.5 px-3">Auditing Description</th>
              <th className="py-2.5 px-3 text-right">Mapped Events</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-[#1c2738]">
            {filteredRequirements.map((req) => (
              <tr key={req.id} className="hover:bg-zinc-50 dark:hover:bg-[#131924]/60 transition">
                <td className="py-2.5 px-3 font-bold text-zinc-900 dark:text-white whitespace-nowrap">
                  {req.id}
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap text-[11px] text-zinc-400">
                  {req.framework.replace('_', ' ')}
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  {req.status === 'passed' ? (
                    <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 uppercase">
                      COMPLIANT
                    </span>
                  ) : req.status === 'warning' ? (
                    <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-500/15 text-amber-500 border border-amber-500/30 uppercase">
                      WARNING
                    </span>
                  ) : (
                    <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-rose-500/15 text-rose-500 border border-rose-500/30 uppercase">
                      NON-COMPLIANT
                    </span>
                  )}
                </td>
                <td className="py-2.5 px-3 text-zinc-900 dark:text-zinc-100 font-medium max-w-xs truncate">
                  {req.title}
                </td>
                <td className="py-2.5 px-3 text-zinc-400 text-[11px] max-w-md truncate">
                  {req.description}
                </td>
                <td className="py-2.5 px-3 text-right font-bold text-[#e01e37] whitespace-nowrap">
                  {req.alerts_count} alerts
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
