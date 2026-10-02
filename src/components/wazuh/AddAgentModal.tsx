'use client';

import { useState } from 'react';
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
    console.log(`[AddAgent] → Submitting new agent creation: "${cleanName}"`);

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
        console.error('[AddAgent] ✗ Creation API returned failure:', data);
        throw new Error(data.error?.message || 'Failed to create agent on Wazuh Manager.');
      }

      console.log('[AddAgent] ✓ Agent created successfully:', data.data);
      setResult(data.data);
      onAgentCreated();
    } catch (err) {
      console.error('[AddAgent] ✗ Creation exception:', err);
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 dark:bg-black/75 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-3xl rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl p-5 sm:p-7 text-left space-y-5 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800/80 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-500/20">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-bold text-zinc-900 dark:text-white">
                {result ? 'Deploy Wazuh Agent' : 'Enroll New Agent'}
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {result
                  ? 'Execute the commands below on your endpoint to install and connect the agent'
                  : 'Register a host on the Wazuh Manager and generate deployment commands'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {/* POST-CREATION DEPLOYMENT VIEW */}
        {result && result.deployment ? (
          <div className="space-y-6">
            <AgentInstallationGuide deployment={result.deployment} />

            {/* Footer Done Action */}
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={handleClose}
                className="px-6 py-2.5 text-sm font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition shadow-lg shadow-indigo-600/20 active:scale-95 cursor-pointer"
              >
                Close & Return to Dashboard
              </button>
            </div>
          </div>
        ) : (
          /* INITIAL CREATION FORM */
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="agent-name-input" className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                Agent Name <span className="text-indigo-600 dark:text-indigo-400">*</span>
              </label>
              <input
                id="agent-name-input"
                type="text"
                placeholder="e.g. MacBook-Apil, Ubuntu-Web-01"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 text-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition"
              />
              <p className="mt-1 text-[11px] text-zinc-500">
                Allowed: letters, numbers, hyphens (-), and underscores (_). No spaces.
              </p>
            </div>

            <div>
              <label htmlFor="agent-ip-input" className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                Client IP / CIDR Constraint <span className="text-zinc-400 dark:text-zinc-500 font-normal">(optional)</span>
              </label>
              <input
                id="agent-ip-input"
                type="text"
                placeholder="any (or specific IP/CIDR like 192.168.1.50)"
                value={ip}
                onChange={(e) => setIp(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition"
              />
              <p className="mt-1 text-[11px] text-zinc-500">
                Leave blank or specify &apos;any&apos; to allow connection from any IP address (recommended for laptops/DHCP).
              </p>
            </div>

            <div>
              <label htmlFor="agent-group-select" className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                Initial Agent Group
              </label>
              <select
                id="agent-group-select"
                value={selectedGroup}
                onChange={(e) => setSelectedGroup(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition"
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
              <p className="mt-1 text-[11px] text-zinc-500">
                Groups control centralized agent configuration and shared rule sets.
              </p>
            </div>

            <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800/80 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 text-xs font-medium rounded-xl text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50 transition shadow-lg shadow-indigo-600/20 active:scale-95 cursor-pointer flex items-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    Enrolling Agent...
                  </>
                ) : (
                  'Enroll & Generate Commands'
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
