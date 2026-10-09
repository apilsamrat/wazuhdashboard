'use client';

import React, { useState } from 'react';
import type { MitreTacticGroup, MitreTechnique } from '@/lib/wazuh/types/mitre';

interface MitreAttackViewProps {
  tactics: MitreTacticGroup[];
}

export function MitreAttackView({ tactics }: MitreAttackViewProps) {
  const [selectedTechnique, setSelectedTechnique] = useState<MitreTechnique | null>(null);

  const totalTacticsAlerts = tactics.reduce((acc, t) => acc + t.totalAlerts, 0);

  return (
    <div className="space-y-4">
      {/* 1. Top MITRE Header & Summary */}
      <div className="p-4 rounded-lg bg-white dark:bg-[#0d1117] border border-zinc-200 dark:border-[#1c2738] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 font-mono">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold uppercase text-zinc-900 dark:text-white">
              MITRE ATT&CK® Enterprise Matrix
            </h3>
            <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-[#e01e37]/15 text-[#e01e37] border border-[#e01e37]/30 uppercase">
              v14.1
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            Real-time adversary tactics and technique correlation detected across active agents.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <div>
            <span className="text-zinc-500 text-[10px] uppercase block">Mapped Tactics</span>
            <span className="text-zinc-900 dark:text-white font-bold">{tactics.length}</span>
          </div>
          <div className="h-6 w-px bg-zinc-200 dark:bg-[#1c2738]" />
          <div>
            <span className="text-zinc-500 text-[10px] uppercase block">Total Technique Hits</span>
            <span className="text-[#e01e37] font-bold">{totalTacticsAlerts} alerts</span>
          </div>
        </div>
      </div>

      {/* 2. MITRE Matrix Columns (Horizontal Scrollable High-Density Grid) */}
      <div className="overflow-x-auto pb-2">
        <div className="inline-flex gap-3 min-w-full">
          {tactics.map((tactic) => (
            <div
              key={tactic.id}
              className="w-56 shrink-0 rounded-lg border border-zinc-200 dark:border-[#1c2738] bg-white dark:bg-[#0d1117] overflow-hidden flex flex-col font-mono"
            >
              {/* Tactic Column Header */}
              <div className="p-2.5 border-b border-zinc-200 dark:border-[#1c2738] bg-zinc-50 dark:bg-[#07090e]">
                <div className="flex items-center justify-between text-[10px] text-zinc-400">
                  <span>{tactic.id}</span>
                  <span className="px-1 py-0.2 rounded bg-zinc-200 dark:bg-[#1c2738] text-zinc-700 dark:text-zinc-300 font-bold">
                    {tactic.totalAlerts}
                  </span>
                </div>
                <div className="text-xs font-bold text-zinc-900 dark:text-white mt-1 truncate">
                  {tactic.name}
                </div>
              </div>

              {/* Techniques Cards */}
              <div className="p-2 space-y-1.5 flex-1">
                {tactic.techniques.map((tech) => (
                  <button
                    key={tech.id}
                    type="button"
                    onClick={() => setSelectedTechnique(tech)}
                    className={`w-full p-2 rounded text-left transition cursor-pointer border ${
                      selectedTechnique?.id === tech.id
                        ? 'bg-[#e01e37]/15 border-[#e01e37] text-white'
                        : tech.alertCount > 10
                        ? 'bg-rose-500/10 border-rose-500/30 hover:border-rose-500/60 text-zinc-800 dark:text-zinc-200'
                        : tech.alertCount > 5
                        ? 'bg-amber-500/10 border-amber-500/30 hover:border-amber-500/60 text-zinc-800 dark:text-zinc-200'
                        : 'bg-zinc-50 dark:bg-[#131924] border-zinc-200 dark:border-[#1c2738] hover:border-zinc-300 dark:hover:border-[#2a3a52] text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-zinc-500 font-bold">{tech.id}</span>
                      <span
                        className={`px-1 py-0.2 rounded font-bold text-[9px] ${
                          tech.alertCount > 10
                            ? 'bg-[#e01e37] text-white'
                            : tech.alertCount > 5
                            ? 'bg-amber-500 text-black'
                            : 'bg-zinc-200 dark:bg-[#1c2738] text-zinc-600 dark:text-zinc-400'
                        }`}
                      >
                        {tech.alertCount}
                      </span>
                    </div>
                    <div className="text-[11px] font-medium leading-tight mt-1 line-clamp-2">
                      {tech.name}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Technique Inspection Drawer */}
      {selectedTechnique && (
        <div className="p-4 rounded-lg bg-zinc-50 dark:bg-[#0d1117] border border-zinc-300 dark:border-[#1c2738] font-mono space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-xs font-bold bg-[#e01e37] text-white">
                {selectedTechnique.id}
              </span>
              <h4 className="text-sm font-bold text-zinc-900 dark:text-white">
                {selectedTechnique.name}
              </h4>
              <span className="text-xs text-zinc-400">&bull; {selectedTechnique.tactic}</span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedTechnique(null)}
              className="text-xs text-zinc-400 hover:text-white cursor-pointer"
            >
              ✕ Close
            </button>
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
            {selectedTechnique.description}
          </p>
          <div className="pt-2 text-[11px] text-zinc-500 flex items-center gap-4">
            <span>Alerts in last 24h: <strong className="text-[#e01e37]">{selectedTechnique.alertCount}</strong></span>
            <span>External reference: <a href={`https://attack.mitre.org/techniques/${selectedTechnique.id.replace('.', '/')}`} target="_blank" rel="noreferrer" className="text-sky-400 hover:underline">MITRE ATT&CK Docs ↗</a></span>
          </div>
        </div>
      )}
    </div>
  );
}
