'use client';

import React, { useState, useMemo } from 'react';
import type { ScaPolicySummary, ScaCheckResult } from '@/lib/wazuh/types/sca';

interface ScaViewProps {
  policies: ScaPolicySummary[];
  checks: ScaCheckResult[];
}

export function ScaView({ policies, checks }: ScaViewProps) {
  const [selectedPolicy, setSelectedPolicy] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'passed' | 'failed'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCheckId, setExpandedCheckId] = useState<number | null>(null);

  const filteredChecks = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return checks.filter((c) => {
      const matchesPolicy = selectedPolicy === 'all' || c.policy_id === selectedPolicy;
      const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
      const matchesSearch =
        q === '' ||
        c.title.toLowerCase().includes(q) ||
        c.rationale.toLowerCase().includes(q) ||
        (c.compliance?.cis && c.compliance.cis.includes(q));
      return matchesPolicy && matchesStatus && matchesSearch;
    });
  }, [checks, selectedPolicy, statusFilter, searchQuery]);

  return (
    <div className="space-y-4 font-mono">
      {/* 1. Policy Summary Benchmark Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {policies.map((policy) => {
          const isSelected = selectedPolicy === policy.policy_id;
          return (
            <div
              key={policy.policy_id}
              onClick={() => setSelectedPolicy(isSelected ? 'all' : policy.policy_id)}
              className={`p-4 rounded-lg bg-white dark:bg-[#0d1117] border cursor-pointer transition space-y-2 ${
                isSelected
                  ? 'border-[#e01e37] shadow-sm shadow-[#e01e37]/15'
                  : 'border-zinc-200 dark:border-[#1c2738] hover:border-zinc-300 dark:hover:border-[#2a3a52]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-zinc-400 uppercase font-semibold">CIS Benchmark</span>
                <span
                  className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                    policy.score >= 90
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : policy.score >= 80
                      ? 'bg-amber-500/15 text-amber-500'
                      : 'bg-rose-500/15 text-rose-500'
                  }`}
                >
                  {policy.score.toFixed(1)}% SCORE
                </span>
              </div>
              <div className="text-xs font-bold text-zinc-900 dark:text-white leading-snug">
                {policy.name}
              </div>
              <div className="pt-2 border-t border-zinc-200 dark:border-[#1c2738] flex items-center justify-between text-[11px]">
                <span className="text-emerald-500 font-bold">{policy.pass_count} Passed</span>
                <span className="text-rose-500 font-bold">{policy.fail_count} Failed</span>
                <span className="text-zinc-500">{policy.total_checks} Total</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* 2. Controls & Search */}
      <div className="p-3 rounded-lg bg-white dark:bg-[#0d1117] border border-zinc-200 dark:border-[#1c2738] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <span className="text-[10px] uppercase text-zinc-400 mr-1">Status:</span>
          {(['all', 'passed', 'failed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1 rounded text-xs font-medium transition cursor-pointer capitalize ${
                statusFilter === st
                  ? 'bg-[#e01e37] text-white'
                  : 'bg-zinc-100 dark:bg-[#131924] text-zinc-600 dark:text-zinc-400 hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
          {selectedPolicy !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedPolicy('all')}
              className="text-[11px] text-[#e01e37] hover:underline ml-2 cursor-pointer"
            >
              Clear Benchmark Filter
            </button>
          )}
        </div>

        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder="Search CIS check, rationale, ID..."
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

      {/* 3. SCA Checks Table */}
      <div className="rounded-lg border border-zinc-200 dark:border-[#1c2738] bg-white dark:bg-[#0d1117] overflow-hidden">
        {filteredChecks.length === 0 ? (
          <div className="py-12 px-4 text-center">
            <p className="text-xs text-zinc-500">No SCA benchmark checks match the criteria.</p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-[#1c2738] bg-zinc-50 dark:bg-[#07090e] text-[10px] uppercase tracking-wider text-zinc-400">
                <th className="py-2.5 px-3">Check ID</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">CIS Control</th>
                <th className="py-2.5 px-3">Rule Title</th>
                <th className="py-2.5 px-3">Target Policy</th>
                <th className="py-2.5 px-3 text-right">Remediation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-[#1c2738]">
              {filteredChecks.map((check) => (
                <React.Fragment key={check.id}>
                  <tr
                    onClick={() => setExpandedCheckId(expandedCheckId === check.id ? null : check.id)}
                    className="hover:bg-zinc-50 dark:hover:bg-[#131924]/60 transition cursor-pointer"
                  >
                    <td className="py-2.5 px-3 text-zinc-500 font-bold whitespace-nowrap">
                      #{check.id}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {check.status === 'passed' ? (
                        <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 uppercase">
                          PASSED
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30 uppercase">
                          FAILED
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-zinc-400 text-[11px]">
                      {check.compliance?.cis || '—'}
                    </td>
                    <td className="py-2.5 px-3 text-zinc-900 dark:text-zinc-100 font-medium max-w-md truncate">
                      {check.title}
                    </td>
                    <td className="py-2.5 px-3 text-zinc-500 text-[11px] whitespace-nowrap">
                      {check.policy_id}
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap text-[#e01e37] hover:underline">
                      {expandedCheckId === check.id ? '▲ Hide' : '▼ View Directive'}
                    </td>
                  </tr>

                  {expandedCheckId === check.id && (
                    <tr className="bg-zinc-100/50 dark:bg-[#07090e]/80">
                      <td colSpan={6} className="p-3 text-[11px] space-y-2 border-b border-zinc-200 dark:border-[#1c2738]">
                        <div>
                          <span className="text-zinc-500 uppercase font-bold text-[10px] block">Rationale:</span>
                          <p className="text-zinc-300 mt-0.5">{check.rationale}</p>
                        </div>
                        {check.remediation && (
                          <div className="p-2 rounded bg-zinc-200 dark:bg-[#131924] border border-zinc-300 dark:border-[#1c2738]">
                            <span className="text-emerald-400 font-bold block text-[10px] uppercase">Remediation Steps:</span>
                            <code className="text-zinc-700 dark:text-zinc-200 text-[10px]">{check.remediation}</code>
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
