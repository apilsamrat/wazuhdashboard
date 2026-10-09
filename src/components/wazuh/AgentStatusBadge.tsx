'use client';

interface AgentStatusBadgeProps {
  status: string;
  className?: string;
}

export function AgentStatusBadge({ status, className = '' }: AgentStatusBadgeProps) {
  const normalized = status.toLowerCase();

  switch (normalized) {
    case 'active':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 ${className}`}
        >
          <span className="relative flex h-1.5 w-1.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
          </span>
          Active
        </span>
      );

    case 'disconnected':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30 ${className}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
          Disconnected
        </span>
      );

    case 'pending':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 ${className}`}
        >
          <span className="relative flex h-1.5 w-1.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-amber-500" />
          </span>
          Pending
        </span>
      );

    case 'never_connected':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border border-zinc-500/30 ${className}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-zinc-500" />
          Never Connected
        </span>
      );

    default:
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/30 ${className}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
          {status}
        </span>
      );
  }
}
