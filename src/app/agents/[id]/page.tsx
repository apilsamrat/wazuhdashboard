import Link from 'next/link';
import { AgentDetailsView } from '@/components/wazuh/AgentDetailsView';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

interface AgentPageProps {
  params: Promise<{ id: string }>;
}

export default async function AgentPage({ params }: AgentPageProps) {
  const { id } = await params;

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#07090e] text-zinc-900 dark:text-zinc-100 flex flex-col font-sans selection:bg-[#e01e37]/30 transition-colors">
      {/* Top Header */}
      <header className="sticky top-0 z-40 border-b border-zinc-200 dark:border-[#1c2738] bg-white/95 dark:bg-[#07090e]/95 backdrop-blur-md transition-colors">
        <div className="max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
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
                Host Telemetry &bull; Agent #{id}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <Link
              href="/"
              className="px-3 py-1.5 text-xs font-mono rounded-md bg-zinc-100 hover:bg-zinc-200 dark:bg-[#0d1117] dark:hover:bg-[#131924] text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-[#1c2738] transition"
            >
              ← Agents Overview
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-[1720px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5">
        <AgentDetailsView agentId={id} />
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-200 dark:border-[#1c2738] bg-white/50 dark:bg-[#07090e]/80 py-3 mt-auto">
        <div className="max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-[10px] font-mono text-zinc-400">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span>Isolated Next.js Server Broker &bull; Zero client-side credentials</span>
          </div>
          <div>Agent #{id} Inspection</div>
        </div>
      </footer>
    </div>
  );
}
