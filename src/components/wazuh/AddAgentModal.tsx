'use client';

import React, { useState } from 'react';
import type { WazuhGroup } from '@/lib/wazuh/types/groups';
import type { AgentDeploymentPlan } from '@/lib/wazuh/types/deployment';
import { AgentInstallationGuide } from './AgentInstallationGuide';

interface AddAgentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAgentCreated: () => void;
  groups: WazuhGroup[];
}

interface CreatedAgentData {
  id: string;
  key: string;
  name: string;
  ip: string;
  group?: string;
  deployment?: AgentDeploymentPlan; 
}

export function AddAgentModal({ isOpen, onClose, onAgentCreated, groups }: AddAgentModalProps) {
  // Form State
  const [name, setName] = useState('');
  const [ip, setIp] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('default');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Deployment Result State
  const [result, setResult] = useState<CreatedAgentData | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setError('Agent name is required.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/wazuh/agents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          ip: ip.trim() || 'any',
          group: selectedGroup || 'default',
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error?.message || 'Failed to create agent on Wazuh Manager.');
      }

      setResult(data.data);
      onAgentCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error creating agent.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setName('');
    setIp('');
    setSelectedGroup('default');
    setError(null);
    setResult(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-xs animate-in fade-in">
      <div className="relative w-full max-w-3xl rounded-xl bg-white dark:bg-[#0d1117] border border-zinc-200 dark:border-[#1c2738] shadow-2xl p-5 sm:p-6 text-left space-y-4 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-[#1c2738] pb-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#e01e37]/10 text-[#e01e37] border border-[#e01e37]/20">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-mono font-bold uppercase text-zinc-900 dark:text-white">
                {result ? 'Deploy Wazuh Agent' : 'Enroll New Agent'}
              </h3>
              <p className="text-[11px] font-mono text-zinc-400">
                {result
                  ? 'Execute the commands below on your endpoint to install and connect the agent'
                  : 'Register a host on the Wazuh Manager and generate deployment plan'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1 rounded text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-[#131924] transition cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs font-mono text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {/* Post-creation Deployment View */}
        {result && result.deployment ? (
          <div className="space-y-4">
            <AgentInstallationGuide deployment={result.deployment} />

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 text-xs font-mono font-semibold rounded-md bg-[#e01e37] hover:bg-[#c1121f] text-white transition cursor-pointer"
              >
                Close & Return to Console
              </button>
            </div>
          </div>
        ) : (
          /* Initial creation form */
          <form onSubmit={handleSubmit} className="space-y-3 font-mono">
            <div>
              <label htmlFor="agent-name-input" className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Agent Name <span className="text-[#e01e37]">*</span>
              </label>
              <input
                id="agent-name-input"
                type="text"
                placeholder="e.g. srv-app-01, debian-edge, mac-workstation"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs bg-zinc-50 dark:bg-[#07090e] border border-zinc-200 dark:border-[#1c2738] rounded-md text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-[#e01e37] transition"
              />
              <p className="mt-1 text-[10px] text-zinc-400">
                Letters, numbers, hyphens (-), and underscores (_).
              </p>
            </div>

            <div>
              <label htmlFor="agent-ip-input" className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Client IP Constraint <span className="text-zinc-400 font-normal">(optional)</span>
              </label>
              <input
                id="agent-ip-input"
                type="text"
                placeholder="any (or specific IP/CIDR like 10.0.0.12)"
                value={ip}
                onChange={(e) => setIp(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-zinc-50 dark:bg-[#07090e] border border-zinc-200 dark:border-[#1c2738] rounded-md text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-[#e01e37] transition"
              />
              <p className="mt-1 text-[10px] text-zinc-400">
                Use &apos;any&apos; to permit dynamic IP or DHCP endpoints.
              </p>
            </div>

            <div>
              <label htmlFor="agent-group-select" className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Configuration Group
              </label>
              <select
                id="agent-group-select"
                value={selectedGroup}
                onChange={(e) => setSelectedGroup(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-zinc-50 dark:bg-[#07090e] border border-zinc-200 dark:border-[#1c2738] rounded-md text-zinc-900 dark:text-white focus:outline-none focus:border-[#e01e37] transition"
              >
                {groups && groups.length > 0 ? (
                  groups.map((group) => (
                    <option key={group.name} value={group.name}>
                      {group.name} ({group.count ?? 0} agents)
                    </option>
                  ))
                ) : (
                  <option value="default">default</option>
                )}
              </select>
            </div>

            <div className="pt-3 border-t border-zinc-200 dark:border-[#1c2738] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleClose}
                className="px-3 py-1.5 text-xs rounded-md text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-1.5 text-xs font-semibold rounded-md bg-[#e01e37] hover:bg-[#c1121f] text-white disabled:opacity-50 transition cursor-pointer flex items-center gap-1.5"
              >
                {isSubmitting ? (
                  <>
                    <svg className="w-3 h-3 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    Enrolling...
                  </>
                ) : (
                  'Enroll & Generate Plan'
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
