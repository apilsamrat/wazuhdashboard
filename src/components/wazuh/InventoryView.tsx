'use client';

import React, { useState, useMemo } from 'react';
import type { SyscollectorInventory } from '@/lib/wazuh/types/inventory';

interface InventoryViewProps {
  inventory: SyscollectorInventory;
}

export function InventoryView({ inventory }: InventoryViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<'processes' | 'ports' | 'packages' | 'interfaces'>('processes');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredProcesses = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return inventory.processes.filter(
      (p) =>
        q === '' ||
        p.name.toLowerCase().includes(q) ||
        p.cmd.toLowerCase().includes(q) ||
        p.user.toLowerCase().includes(q) ||
        p.agent_name.toLowerCase().includes(q)
    );
  }, [inventory.processes, searchQuery]);

  const filteredPorts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return inventory.ports.filter(
      (p) =>
        q === '' ||
        p.local_port.toString().includes(q) ||
        p.process_name.toLowerCase().includes(q) ||
        p.agent_name.toLowerCase().includes(q)
    );
  }, [inventory.ports, searchQuery]);

  const filteredPackages = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return inventory.packages.filter(
      (pkg) =>
        q === '' ||
        pkg.name.toLowerCase().includes(q) ||
        pkg.version.toLowerCase().includes(q) ||
        pkg.vendor.toLowerCase().includes(q) ||
        pkg.agent_name.toLowerCase().includes(q)
    );
  }, [inventory.packages, searchQuery]);

  const filteredInterfaces = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return inventory.interfaces.filter(
      (iface) =>
        q === '' ||
        iface.name.toLowerCase().includes(q) ||
        iface.ipv4.includes(q) ||
        iface.mac.toLowerCase().includes(q) ||
        iface.agent_name.toLowerCase().includes(q)
    );
  }, [inventory.interfaces, searchQuery]);

  return (
    <div className="space-y-4 font-mono">
      {/* 1. Sub-Navigation Tabs & Controls */}
      <div className="p-3 rounded-lg bg-white dark:bg-[#0d1117] border border-zinc-200 dark:border-[#1c2738] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => setActiveSubTab('processes')}
            className={`px-3 py-1.5 rounded-md font-medium transition cursor-pointer flex items-center gap-1.5 ${activeSubTab === 'processes'
                ? 'bg-[#e01e37] text-white'
                : 'bg-zinc-100 dark:bg-[#131924] text-zinc-600 dark:text-zinc-400 hover:text-white'
              }`}
          >
            <span>Running Processes</span>
            <span className="text-[10px] opacity-80">({inventory.processes.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('ports')}
            className={`px-3 py-1.5 rounded-md font-medium transition cursor-pointer flex items-center gap-1.5 ${activeSubTab === 'ports'
                ? 'bg-[#e01e37] text-white'
                : 'bg-zinc-100 dark:bg-[#131924] text-zinc-600 dark:text-zinc-400 hover:text-white'
              }`}
          >
            <span>Listening Ports</span>
            <span className="text-[10px] opacity-80">({inventory.ports.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('packages')}
            className={`px-3 py-1.5 rounded-md font-medium transition cursor-pointer flex items-center gap-1.5 ${activeSubTab === 'packages'
                ? 'bg-[#e01e37] text-white'
                : 'bg-zinc-100 dark:bg-[#131924] text-zinc-600 dark:text-zinc-400 hover:text-white'
              }`}
          >
            <span>Installed Packages</span>
            <span className="text-[10px] opacity-80">({inventory.packages.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('interfaces')}
            className={`px-3 py-1.5 rounded-md font-medium transition cursor-pointer flex items-center gap-1.5 ${activeSubTab === 'interfaces'
                ? 'bg-[#e01e37] text-white'
                : 'bg-zinc-100 dark:bg-[#131924] text-zinc-600 dark:text-zinc-400 hover:text-white'
              }`}
          >
            <span>Network Interfaces</span>
            <span className="text-[10px] opacity-80">({inventory.interfaces.length})</span>
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <input
            type="text"
            placeholder="Search telemetry..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-3 py-1.5 text-xs bg-zinc-50 dark:bg-[#07090e] border border-zinc-200 dark:border-[#1c2738] rounded-md text-zinc-900 dark:text-white placeholder-zinc-500 focus:outline-none focus:border-[#e01e37]"
          />
        </div>
      </div>

      {/* 2. Content Display Tables */}
      <div className="rounded-lg border border-zinc-200 dark:border-[#1c2738] bg-white dark:bg-[#0d1117] overflow-hidden text-xs">
        {/* Processes View */}
        {activeSubTab === 'processes' && (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-[#1c2738] bg-zinc-50 dark:bg-[#07090e] text-[10px] uppercase tracking-wider text-zinc-400">
                <th className="py-2.5 px-3">PID</th>
                <th className="py-2.5 px-3">Process</th>
                <th className="py-2.5 px-3">User</th>
                <th className="py-2.5 px-3">CPU</th>
                <th className="py-2.5 px-3">Memory</th>
                <th className="py-2.5 px-3">Command Line</th>
                <th className="py-2.5 px-3 text-right">Agent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-[#1c2738]">
              {filteredProcesses.map((p) => (
                <tr key={`${p.agent_id}-${p.pid}`} className="hover:bg-zinc-50 dark:hover:bg-[#131924]/60 transition">
                  <td className="py-2 px-3 text-zinc-500 font-bold whitespace-nowrap">#{p.pid}</td>
                  <td className="py-2 px-3 font-semibold text-zinc-900 dark:text-white whitespace-nowrap">{p.name}</td>
                  <td className="py-2 px-3 text-zinc-400 whitespace-nowrap">{p.user}</td>
                  <td className="py-2 px-3 text-zinc-300 tabular-nums whitespace-nowrap">{p.cpu_percent}%</td>
                  <td className="py-2 px-3 text-zinc-300 tabular-nums whitespace-nowrap">{p.memory_mb.toFixed(1)} MB</td>
                  <td className="py-2 px-3 text-zinc-400 text-[11px] max-w-md truncate font-sans">{p.cmd}</td>
                  <td className="py-2 px-3 text-right text-zinc-400 whitespace-nowrap">{p.agent_name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Ports View */}
        {activeSubTab === 'ports' && (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-[#1c2738] bg-zinc-50 dark:bg-[#07090e] text-[10px] uppercase tracking-wider text-zinc-400">
                <th className="py-2.5 px-3">Port</th>
                <th className="py-2.5 px-3">Proto</th>
                <th className="py-2.5 px-3">Local Address</th>
                <th className="py-2.5 px-3">State</th>
                <th className="py-2.5 px-3">Process</th>
                <th className="py-2.5 px-3">PID</th>
                <th className="py-2.5 px-3 text-right">Agent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-[#1c2738]">
              {filteredPorts.map((p, idx) => (
                <tr key={`${p.agent_id}-${p.local_port}-${idx}`} className="hover:bg-zinc-50 dark:hover:bg-[#131924]/60 transition">
                  <td className="py-2 px-3 font-bold text-[#e01e37] whitespace-nowrap">:{p.local_port}</td>
                  <td className="py-2 px-3 text-zinc-400 uppercase text-[11px] whitespace-nowrap">{p.protocol}</td>
                  <td className="py-2 px-3 text-zinc-300 whitespace-nowrap">{p.local_ip}:{p.local_port}</td>
                  <td className="py-2 px-3 whitespace-nowrap">
                    <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      {p.state}
                    </span>
                  </td>
                  <td className="py-2 px-3 font-semibold text-zinc-900 dark:text-white whitespace-nowrap">{p.process_name}</td>
                  <td className="py-2 px-3 text-zinc-500 whitespace-nowrap">#{p.pid}</td>
                  <td className="py-2 px-3 text-right text-zinc-400 whitespace-nowrap">{p.agent_name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Packages View */}
        {activeSubTab === 'packages' && (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-[#1c2738] bg-zinc-50 dark:bg-[#07090e] text-[10px] uppercase tracking-wider text-zinc-400">
                <th className="py-2.5 px-3">Package Name</th>
                <th className="py-2.5 px-3">Version</th>
                <th className="py-2.5 px-3">Vendor</th>
                <th className="py-2.5 px-3">Arch</th>
                <th className="py-2.5 px-3 text-right">Agent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-[#1c2738]">
              {filteredPackages.map((pkg, idx) => (
                <tr key={`${pkg.agent_id}-${pkg.name}-${idx}`} className="hover:bg-zinc-50 dark:hover:bg-[#131924]/60 transition">
                  <td className="py-2 px-3 font-bold text-zinc-900 dark:text-white whitespace-nowrap">{pkg.name}</td>
                  <td className="py-2 px-3 text-zinc-300 whitespace-nowrap">{pkg.version}</td>
                  <td className="py-2 px-3 text-zinc-400 whitespace-nowrap">{pkg.vendor}</td>
                  <td className="py-2 px-3 text-zinc-500 whitespace-nowrap">{pkg.architecture}</td>
                  <td className="py-2 px-3 text-right text-zinc-400 whitespace-nowrap">{pkg.agent_name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Interfaces View */}
        {activeSubTab === 'interfaces' && (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-[#1c2738] bg-zinc-50 dark:bg-[#07090e] text-[10px] uppercase tracking-wider text-zinc-400">
                <th className="py-2.5 px-3">Interface</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">IPv4 Address</th>
                <th className="py-2.5 px-3">MAC Address</th>
                <th className="py-2.5 px-3">MTU</th>
                <th className="py-2.5 px-3 text-right">Agent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-[#1c2738]">
              {filteredInterfaces.map((iface, idx) => (
                <tr key={`${iface.agent_id}-${iface.name}-${idx}`} className="hover:bg-zinc-50 dark:hover:bg-[#131924]/60 transition">
                  <td className="py-2 px-3 font-bold text-zinc-900 dark:text-white whitespace-nowrap">{iface.name}</td>
                  <td className="py-2 px-3 whitespace-nowrap">
                    <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 uppercase">
                      {iface.state}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-zinc-200 font-semibold whitespace-nowrap">{iface.ipv4}</td>
                  <td className="py-2 px-3 text-zinc-400 whitespace-nowrap">{iface.mac}</td>
                  <td className="py-2 px-3 text-zinc-500 whitespace-nowrap">{iface.mtu}</td>
                  <td className="py-2 px-3 text-right text-zinc-400 whitespace-nowrap">{iface.agent_name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
