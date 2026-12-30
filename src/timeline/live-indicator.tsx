'use client';

import { formatClock } from '../lib/format-time.js';
import { cn } from '../lib/utils.js';

export interface LiveIndicatorProps {
  now: Date;
  /** Optional IANA timezone for the displayed clock. */
  tz?: string;
  className?: string;
}

export function LiveIndicator({ now, tz, className }: LiveIndicatorProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn('relative h-0 pointer-events-none', className)}
    >
      {/* The solid fill, not `bg-success`: its white 11px label clears WCAG AA. */}
      <span className="pointer-events-auto absolute left-0 top-0 inline-flex items-center rounded-md bg-success-solid px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-solid-foreground shadow-[0_6px_18px_color-mix(in_oklab,var(--success)_35%,transparent)]">
        LIVE
      </span>
      <span
        aria-hidden="true"
        className="absolute right-0 top-1/2 left-[60px] h-px bg-gradient-to-r from-success via-success/30 to-transparent"
      />
      {/* The `-text` ink, so the 10px clock label clears WCAG AA on a card. */}
      <span
        data-chromatic="ignore"
        className="absolute right-1.5 top-[-2px] text-[10px] font-semibold tabular-nums text-success-text"
      >
        {formatClock(now, { tz })}
      </span>
    </div>
  );
}
