'use client';

import { useState } from 'react';
import type {
  AgentDeploymentPlan,
  LinuxPackageType,
  MacArchitecture,
  PlatformId,
} from '@/lib/wazuh/types/deployment';

interface AgentInstallationGuideProps {
  deployment: AgentDeploymentPlan;
  initialPlatform?: PlatformId;
  initialMacArch?: MacArchitecture;
  initialLinuxType?: LinuxPackageType;
  showHostDetails?: boolean;
}

export function AgentInstallationGuide({
  deployment,
  initialPlatform = 'macos',
  initialMacArch = 'arm64',
  initialLinuxType = 'deb',
  showHostDetails = true,
}: AgentInstallationGuideProps) {
  const [activePlatform, setActivePlatform] = useState<PlatformId>(initialPlatform);
  const [macArch, setMacArch] = useState<MacArchitecture>(initialMacArch);
  const [linuxType, setLinuxType] = useState<LinuxPackageType>(initialLinuxType);
  const [viewMode, setViewMode] = useState<'oneliner' | 'steps'>('oneliner');
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null);
  const [showRawKey, setShowRawKey] = useState(false);

  const copyToClipboard = (text: string, targetKey: string) => {
    navigator.clipboard.writeText(text);
    setCopiedTarget(targetKey);
    console.log(`[InstallationGuide] Copied ${targetKey} to clipboard`);
    setTimeout(() => {
      setCopiedTarget((current) => (current === targetKey ? null : current));
    }, 2000);
  };

  // Resolve current active instructions based on selections
  const currentInstructions = (() => {
    if (activePlatform === 'macos') {
      return macArch === 'arm64'
        ? deployment.instructions.macos.arm64
        : deployment.instructions.macos.intel64;
    }
    if (activePlatform === 'linux') {
      return linuxType === 'deb'
        ? deployment.instructions.linux.deb
        : deployment.instructions.linux.rpm;
    }
    return deployment.instructions.windows;
  })();

  return (
    <div className="space-y-6 text-left">
      {/* 1. Agent Information & Manager Details Bar */}
      {showHostDetails && (
        <div className="rounded-xl bg-slate-50 dark:bg-zinc-950/90 border border-slate-200 dark:border-zinc-800 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Registered Host Details
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
              Manager Registered
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs pt-1">
            <div>
              <span className="text-slate-400 dark:text-zinc-500 block text-[11px]">Agent ID</span>
              <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 text-sm">
                {deployment.agent.id}
              </span>
            </div>
            <div>
              <span className="text-slate-400 dark:text-zinc-500 block text-[11px]">Agent Name</span>
              <span className="font-semibold text-slate-900 dark:text-white truncate block">
                {deployment.agent.name}
              </span>
            </div>
            <div>
              <span className="text-slate-400 dark:text-zinc-500 block text-[11px]">Assigned IP</span>
              <span className="font-mono text-slate-700 dark:text-zinc-300">{deployment.agent.ip}</span>
            </div>
            <div>
              <span className="text-slate-400 dark:text-zinc-500 block text-[11px]">Group</span>
              <span className="font-medium text-slate-700 dark:text-zinc-300">
                {deployment.agent.group || 'default'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 dark:text-zinc-500 block text-[11px]">Manager Gateway</span>
              <span className="font-mono text-slate-700 dark:text-zinc-300">
                {deployment.manager.address}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Explanatory Callout Banner */}
      <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-200 text-xs flex items-start gap-2.5">
        <span className="p-1 rounded-md bg-amber-500/20 text-amber-400 shrink-0 mt-0.5">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </span>
        <p className="leading-relaxed">
          <strong>Endpoint Installation Required:</strong> Run the commands below inside the terminal or command prompt of the target host. This will download the official Wazuh {deployment.manager.version} package, configure the manager connection, register this agent&apos;s key, and start the daemon.
        </p>
      </div>

      {/* 2. Platform Selection Tabs */}
      <div className="space-y-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 block">
          Select Endpoint Operating System
        </span>

        <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800">
          {/* macOS */}
          <button
            type="button"
            onClick={() => setActivePlatform('macos')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-semibold transition cursor-pointer ${activePlatform === 'macos'
              ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-white shadow-md'
              : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.61-.75 1.04-1.8 1.01-2.87-.96.04-2.14.65-2.79 1.41-.54.63-.99 1.68-.93 2.74 1.07.08 2.1-.53 2.71-1.28z" />
            </svg>
            <span>macOS</span>
          </button>

          {/* Linux */}
          <button
            type="button"
            onClick={() => setActivePlatform('linux')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-semibold transition cursor-pointer ${activePlatform === 'linux'
              ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-white shadow-md'
              : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 12h14M12 5l7 7-7 7" />
            </svg>
            <span>Linux</span>
          </button>

          {/* Windows */}
          <button
            type="button"
            onClick={() => setActivePlatform('windows')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-semibold transition cursor-pointer ${activePlatform === 'windows'
              ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-white shadow-md'
              : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M0 3.449L9.75 2.1v9.451H0m10.949-9.602L24 0v11.4H10.949M0 12.6h9.75v9.451L0 20.699M10.949 12.6H24V24l-12.902-1.799" />
            </svg>
            <span>Windows</span>
          </button>
        </div>

        {/* Architecture Sub-Toggles for macOS */}
        {activePlatform === 'macos' && (
          <div className="flex items-center gap-2 pt-1">
            <span className="text-[11px] text-slate-500 dark:text-zinc-400">Architecture:</span>
            <div className="inline-flex rounded-lg bg-slate-100 dark:bg-zinc-950 p-1 border border-slate-200 dark:border-zinc-800 text-xs">
              <button
                type="button"
                onClick={() => setMacArch('arm64')}
                className={`px-3 py-1 rounded-md transition cursor-pointer font-medium ${macArch === 'arm64'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
                  }`}
              >
                Apple Silicon (M1 / M2 / M3 / M4)
              </button>
              <button
                type="button"
                onClick={() => setMacArch('intel64')}
                className={`px-3 py-1 rounded-md transition cursor-pointer font-medium ${macArch === 'intel64'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
                  }`}
              >
                Intel (x86_64)
              </button>
            </div>
          </div>
        )}

        {/* Distribution Sub-Toggles for Linux */}
        {activePlatform === 'linux' && (
          <div className="flex items-center gap-2 pt-1">
            <span className="text-[11px] text-slate-500 dark:text-zinc-400">Distribution:</span>
            <div className="inline-flex rounded-lg bg-slate-100 dark:bg-zinc-950 p-1 border border-slate-200 dark:border-zinc-800 text-xs">
              <button
                type="button"
                onClick={() => setLinuxType('deb')}
                className={`px-3 py-1 rounded-md transition cursor-pointer font-medium ${linuxType === 'deb'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
                  }`}
              >
                Debian / Ubuntu / Kali / Mint (APT)
              </button>
              <button
                type="button"
                onClick={() => setLinuxType('rpm')}
                className={`px-3 py-1 rounded-md transition cursor-pointer font-medium ${linuxType === 'rpm'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
                  }`}
              >
                RHEL / CentOS / Rocky / Fedora (RPM)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 3. Installation Commands Section */}
      {currentInstructions && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                Installation Commands
              </span>
              {currentInstructions.badge && (
                <span className="px-2 py-0.5 rounded text-[10px] bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-mono border border-slate-200 dark:border-zinc-700">
                  {currentInstructions.badge}
                </span>
              )}
            </div>

            {/* Mode switcher: One-Liner vs Step-by-Step */}
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-zinc-950 p-1 rounded-lg border border-slate-200 dark:border-zinc-800 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('oneliner')}
                className={`px-2.5 py-0.5 rounded transition cursor-pointer ${viewMode === 'oneliner'
                  ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-white font-medium shadow-sm'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
              >
                One-Liner
              </button>
              <button
                type="button"
                onClick={() => setViewMode('steps')}
                className={`px-2.5 py-0.5 rounded transition cursor-pointer ${viewMode === 'steps'
                  ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-white font-medium shadow-sm'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
              >
                Step-by-Step
              </button>
            </div>
          </div>

          {viewMode === 'oneliner' ? (
            /* One-Liner Command Box */
            <div className="rounded-xl bg-[#090d16] dark:bg-zinc-950 border border-slate-800 dark:border-zinc-800 overflow-hidden shadow-md">
              <div className="flex items-center justify-between px-4 py-2.5 bg-[#0f172a] dark:bg-zinc-900/80 border-b border-slate-800 dark:border-zinc-800 text-xs">
                <span className="font-mono text-slate-400 dark:text-zinc-400 flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 inline-block" />
                  {activePlatform === 'windows'
                    ? 'PowerShell (Run as Administrator)'
                    : 'Terminal (Run with sudo)'}
                </span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(currentInstructions.oneLinerCommand, 'oneliner')}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs transition cursor-pointer"
                >
                  {copiedTarget === 'oneliner' ? (
                    <>
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                      </svg>
                      Copied to Clipboard!
                    </>
                  ) : (
                    <>
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      Copy All Commands
                    </>
                  )}
                </button>
              </div>
              <div className="p-4 font-mono text-xs text-slate-200 dark:text-zinc-200 overflow-x-auto whitespace-pre-wrap break-all select-all leading-relaxed">
                {currentInstructions.oneLinerCommand}
              </div>
            </div>
          ) : (
            /* Step-by-Step Breakdown */
            <div className="space-y-3">
              {currentInstructions.steps.map((step) => (
                <div
                  key={step.step}
                  className="rounded-xl bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 p-3.5 space-y-2 text-xs shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800 dark:text-zinc-200 flex items-center gap-2">
                      <span className="h-5 w-5 rounded-full bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-[11px] font-bold">
                        {step.step}
                      </span>
                      {step.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(step.command, `step-${step.step}`)}
                      className="text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300 font-medium flex items-center gap-1 cursor-pointer"
                    >
                      {copiedTarget === `step-${step.step}` ? '✓ Copied' : 'Copy'}
                    </button>
                  </div>
                  {step.description && (
                    <p className="text-[11px] text-slate-500 dark:text-zinc-500 pl-7">{step.description}</p>
                  )}
                  <div className="ml-7 p-2.5 rounded-lg bg-slate-900 dark:bg-zinc-900 border border-slate-800 dark:border-zinc-800/80 font-mono text-[11px] text-slate-200 dark:text-zinc-300 overflow-x-auto whitespace-pre-wrap break-all select-all">
                    {step.command}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. Collapsible Raw Enrollment Key Section */}
      <div className="rounded-xl border border-slate-200 dark:border-zinc-800/80 bg-slate-50 dark:bg-zinc-950/60 overflow-hidden text-xs">
        <button
          type="button"
          onClick={() => setShowRawKey(!showRawKey)}
          className="w-full px-4 py-3 flex items-center justify-between text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200 transition cursor-pointer"
        >
          <span className="font-medium flex items-center gap-2">
            <svg
              className={`w-3.5 h-3.5 transition-transform ${showRawKey ? 'rotate-90' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
            </svg>
            Manual Enrollment Key Details
          </span>
          <span className="text-[11px] text-slate-500 dark:text-zinc-500 font-mono">
            {showRawKey ? 'Hide key' : 'Show raw key'}
          </span>
        </button>

        {showRawKey && (
          <div className="p-4 pt-1 border-t border-slate-200 dark:border-zinc-800/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                Use this key with <code className="font-mono text-slate-800 dark:text-zinc-300">manage_agents -i</code> on existing installations:
              </span>
              <button
                type="button"
                onClick={() => copyToClipboard(deployment.agent.key, 'raw-key')}
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300 font-semibold cursor-pointer"
              >
                {copiedTarget === 'raw-key' ? '✓ Copied' : 'Copy Key'}
              </button>
            </div>
            <div className="p-3 rounded-lg bg-white dark:bg-zinc-900 font-mono text-[11px] text-slate-800 dark:text-zinc-300 break-all select-all border border-slate-200 dark:border-zinc-800">
              {deployment.agent.key || 'No key generated.'}
            </div>
          </div>
        )}
      </div>

      {/* 5. Official Wazuh Documentation Link */}
      {currentInstructions && (
        <div className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-800/30 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-600 dark:text-indigo-400">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                />
              </svg>
            </span>
            <div>
              <span className="font-semibold text-indigo-950 dark:text-indigo-200 block">
                Wazuh v{deployment.manager.version} Documentation
              </span>
              <span className="text-[11px] text-indigo-600/80 dark:text-indigo-300/70">
                {currentInstructions.docTitle}
              </span>
            </div>
          </div>
          <a
            href={currentInstructions.docUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600/10 hover:bg-indigo-600/20 dark:bg-indigo-600/30 dark:hover:bg-indigo-600/50 text-indigo-700 dark:text-indigo-300 text-xs font-medium border border-indigo-500/30 transition shrink-0"
          >
            <span>View Official Docs</span>
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
              />
            </svg>
          </a>
        </div>
      )}
    </div>
  );
}
