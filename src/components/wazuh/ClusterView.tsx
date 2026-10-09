'use client';

import React from 'react';
import type { WazuhSystemHealth } from '@/lib/wazuh/types/cluster';

interface ClusterViewProps {
  health: WazuhSystemHealth;
  isLoading?: boolean;
}

export function ClusterView({ health, isLoading = false }: ClusterViewProps) {
  const { manager, indexer } = health;

  return (
    <div className="space-y-4">
      {/* 1. Infrastructure Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Manager Node Card */}
        <div className="p-4 rounded-lg bg-white dark:bg-[#0d1117] border border-zinc-200 dark:border-[#1c2738] font-mono space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-zinc-400 uppercase font-semibold">Manager Master Node</span>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              ONLINE
            </span>
          </div>
          <div>
            <div className="text-sm font-bold text-zinc-900 dark:text-white">{manager.node_name}</div>
            <div className="text-[11px] text-zinc-400">{manager.cluster_name}</div>
          </div>
          <div className="text-[11px] space-y-1 pt-2 border-t border-zinc-200 dark:border-[#1c2738] text-zinc-500">
            <div className="flex justify-between">
              <span>Version:</span>
              <span className="text-zinc-800 dark:text-zinc-200 font-semibold">{manager.version}</span>
            </div>
            <div className="flex justify-between">
              <span>OpenSSL:</span>
              <span className="text-zinc-800 dark:text-zinc-200">{manager.openssl_version.split(' ')[0]} {manager.openssl_version.split(' ')[1]}</span>
            </div>
          </div>
        </div>

        {/* Indexer / OpenSearch Cluster Card */}
        <div className="p-4 rounded-lg bg-white dark:bg-[#0d1117] border border-zinc-200 dark:border-[#1c2738] font-mono space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-zinc-400 uppercase font-semibold">Wazuh Indexer Engine</span>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              GREEN
            </span>
          </div>
          <div>
            <div className="text-sm font-bold text-zinc-900 dark:text-white">{indexer.engine}</div>
            <div className="text-[11px] text-zinc-400">{indexer.cluster_name}</div>
          </div>
          <div className="text-[11px] space-y-1 pt-2 border-t border-zinc-200 dark:border-[#1c2738] text-zinc-500">
            <div className="flex justify-between">
              <span>Documents:</span>
              <span className="text-zinc-800 dark:text-zinc-200 font-semibold">{indexer.docs_count.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span>Storage Used:</span>
              <span className="text-zinc-800 dark:text-zinc-200 font-semibold">{indexer.storage_formatted}</span>
            </div>
          </div>
        </div>

        {/* Compliance & FIM Card */}
        <div className="p-4 rounded-lg bg-white dark:bg-[#0d1117] border border-zinc-200 dark:border-[#1c2738] font-mono space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-zinc-400 uppercase font-semibold">SCA & Integrity Scope</span>
            <span className="text-[10px] text-sky-400 font-bold">CIS BENCHMARKS</span>
          </div>
          <div>
            <div className="text-2xl font-bold text-emerald-500">{health.sca_compliance_score}%</div>
            <div className="text-[11px] text-zinc-400">Security Configuration Score</div>
          </div>
          <div className="text-[11px] space-y-1 pt-2 border-t border-zinc-200 dark:border-[#1c2738] text-zinc-500">
            <div className="flex justify-between">
              <span>FIM Monitored Files:</span>
              <span className="text-zinc-800 dark:text-zinc-200 font-semibold">{health.fim_files_monitored.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span>JVM Heap Usage:</span>
              <span className="text-zinc-800 dark:text-zinc-200">{indexer.jvm_heap_used_percent}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Active Daemons Grid */}
      <div className="p-4 rounded-lg bg-white dark:bg-[#0d1117] border border-zinc-200 dark:border-[#1c2738] space-y-3 font-mono">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Core Wazuh Daemons & Subsystems
          </h3>
          <span className="text-[10px] text-emerald-500 font-bold">
            {manager.daemons.filter((d) => d.status === 'running').length} / {manager.daemons.length} ACTIVE
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {manager.daemons.map((daemon) => (
            <div
              key={daemon.name}
              className="p-3 rounded-md bg-zinc-50 dark:bg-[#131924] border border-zinc-200 dark:border-[#1c2738] flex items-start justify-between gap-2"
            >
              <div>
                <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">{daemon.name}</div>
                <div className="text-[10px] text-zinc-400 mt-0.5 leading-snug">{daemon.description}</div>
              </div>
              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 uppercase shrink-0">
                {daemon.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Indexer Details & Cluster Nodes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono">
        {/* OpenSearch Indices & Shards */}
        <div className="p-4 rounded-lg bg-white dark:bg-[#0d1117] border border-zinc-200 dark:border-[#1c2738] space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Indexer Storage & Indices
          </h3>
          <div className="divide-y divide-zinc-200 dark:divide-[#1c2738] text-xs">
            <div className="py-2 flex justify-between">
              <span className="text-zinc-400">Active Indices</span>
              <span className="font-bold text-zinc-900 dark:text-white">{indexer.indices_count}</span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-zinc-400">Total Primary & Replica Shards</span>
              <span className="font-bold text-zinc-900 dark:text-white">{indexer.shards_count}</span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-zinc-400">Cluster Nodes</span>
              <span className="font-bold text-zinc-900 dark:text-white">{indexer.nodes_count} Nodes</span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-zinc-400">Disk Space Consumed</span>
              <span className="font-bold text-zinc-900 dark:text-white">{indexer.storage_formatted}</span>
            </div>
          </div>
        </div>

        {/* Manager Nodes */}
        <div className="p-4 rounded-lg bg-white dark:bg-[#0d1117] border border-zinc-200 dark:border-[#1c2738] space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Manager Cluster Topology
          </h3>
          <div className="space-y-2">
            {manager.nodes.map((node) => (
              <div
                key={node.name}
                className="p-2.5 rounded bg-zinc-50 dark:bg-[#131924] border border-zinc-200 dark:border-[#1c2738] flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-bold text-zinc-900 dark:text-white mr-2">{node.name}</span>
                  <span className="px-1.5 py-0.2 rounded text-[9px] bg-zinc-200 dark:bg-[#1c2738] text-zinc-700 dark:text-zinc-300 uppercase">
                    {node.type}
                  </span>
                  <div className="text-[10px] text-zinc-400 mt-0.5">IP: {node.ip} &bull; v{node.version}</div>
                </div>
                <span className="text-emerald-500 font-bold text-[11px] flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Active
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
