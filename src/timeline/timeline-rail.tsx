'use client';

import { Archive } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '../lib/utils.js';
import { DateSwitcher } from './date-switcher.js';
import { LiveIndicator } from './live-indicator.js';
import { TimelineTape } from './timeline-tape.js';
import type { TimelineEvent } from './types.js';

export interface TimelineRailProps {
  date: Date;
  now: Date;
  events: TimelineEvent[];
  /** px per second. Default 1.2 (72 px/min). */
  zoom?: number;
  /** When true (default), tape auto-scrolls to keep LIVE pinned. */
  followLive?: boolean;
  tz?: string;
  onZoomChange?: (px: number) => void;
  onDateChange?: (next: Date) => void;
  onSelect?: (event: TimelineEvent) => void;
  onFollowChange?: (following: boolean) => void;
  /** Click target on the "Manage retention" footer. */
  onManageRetention?: () => void;
  className?: string;
}

const FUTURE_PAD_SEC = 300;
const PAST_SPAN_SEC = 6 * 60 * 60;
const STICKY_TOP_PX = 12;

export function TimelineRail({
  date,
  now,
  events,
  zoom = 1.2,
  followLive = true,
  tz,
  onZoomChange,
  onDateChange,
  onSelect,
  onFollowChange,
  onManageRetention,
  className,
}: TimelineRailProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [isFollowing, setIsFollowing] = useState(followLive);

  // Mirror parent prop changes into local state so a controlled toggle of
  // `followLive` from outside actually flips auto-follow.
  useEffect(() => {
    setIsFollowing(followLive);
  }, [followLive]);

  const liveCount = useMemo(() => events.filter((e) => e.isLive).length, [events]);
  const totalCalls = useMemo(() => events.filter((e) => e.kind === 'session').length, [events]);

  // NOW y inside the tape canvas
  const nowY = FUTURE_PAD_SEC * zoom;

  // Keep LIVE pinned by auto-scrolling when isFollowing
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (isFollowing) {
      el.scrollTop = nowY - STICKY_TOP_PX;
    }
  }, [isFollowing, nowY]);

  // Detect manual scroll-away → flip off auto-follow
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      if (!el) return;
      const expected = nowY - STICKY_TOP_PX;
      const drift = Math.abs(el.scrollTop - expected);
      if (drift > 32 && isFollowing) {
        setIsFollowing(false);
        onFollowChange?.(false);
      }
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [nowY, isFollowing, onFollowChange]);

  const jumpToLive = () => {
    setIsFollowing(true);
    onFollowChange?.(true);
  };

  return (
    <aside
      className={cn(
        'relative flex h-full flex-col border-r border-border bg-card text-sm',
        className
      )}
      data-meda-component="timeline-rail"
    >
      <div className="px-3.5 pb-2.5 pt-3.5">
        <DateSwitcher value={date} now={now} tz={tz} onChange={(d) => onDateChange?.(d)} />
      </div>

      {/* Zoom */}
      <div className="flex items-center gap-2.5 px-3.5 pb-3">
        <ZoomBtn label="−" onClick={() => onZoomChange?.(Math.max(0.2, zoom - 0.4))} />
        <ZoomTrack value={zoom} min={0.2} max={6} />
        <ZoomBtn label="+" onClick={() => onZoomChange?.(Math.min(6, zoom + 0.4))} />
      </div>

      {/* Status row */}
      <div className="flex items-center gap-2 border-b border-border px-3.5 pb-2.5 text-[11px] tabular-nums text-muted-foreground">
        {liveCount > 0 && (
          // The `-text` ink so the 11px label clears WCAG AA on a card; the
          // dot keeps the plain status color.
          <span className="inline-flex items-center gap-1.5 font-semibold text-success-text">
            <span className="size-1.5 animate-pulse rounded-full bg-success shadow-[0_0_0_3px_color-mix(in_oklab,var(--success)_18%,transparent)]" />
            {liveCount} live
          </span>
        )}
        <span className="ml-auto">
          <strong className="font-semibold text-foreground">{totalCalls}</strong> sessions
        </span>
      </div>

      {/* Scroll area */}
      <div ref={scrollRef} className="relative flex-1 overflow-y-auto overflow-x-hidden pb-16">
        <div className="sticky top-3 z-10 mx-3.5">
          <LiveIndicator now={now} tz={tz} />
        </div>
        <TimelineTape
          now={now}
          events={events}
          pxPerSec={zoom}
          futurePadSec={FUTURE_PAD_SEC}
          pastSpanSec={PAST_SPAN_SEC}
          tz={tz}
          onSelect={onSelect}
        />
      </div>

      {/* Jump-to-live */}
      {!isFollowing && (
        <button
          type="button"
          onClick={jumpToLive}
          // The solid fill, darker on hover, so the 11px label clears WCAG AA
          // in both states.
          className="absolute right-3 top-32 z-20 inline-flex items-center gap-1.5 rounded-full bg-success-solid px-3 py-1 text-[11px] font-semibold text-solid-foreground shadow-md hover:bg-[color-mix(in_oklab,var(--success-solid,var(--success))_85%,black)]"
        >
          Jump to live
        </button>
      )}

      {/* Footer */}
      <button
        type="button"
        onClick={() => onManageRetention?.()}
        className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-center gap-1.5 bg-gradient-to-t from-card via-card/85 to-transparent px-3.5 py-2.5 text-[12px] text-primary hover:text-primary/80"
      >
        <Archive className="size-3.5" /> Manage retention
      </button>
    </aside>
  );
}

function ZoomBtn({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex size-5 items-center justify-center rounded bg-muted text-sm leading-none text-muted-foreground hover:text-foreground"
    >
      {label}
    </button>
  );
}

function ZoomTrack({ value, min, max }: { value: number; min: number; max: number }) {
  const pct = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
  return (
    <div
      tabIndex={0}
      role="slider"
      aria-label="Zoom"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      className="relative h-1 flex-1 rounded-sm bg-muted"
    >
      <span
        className="absolute -top-[3px] size-2.5 -translate-x-1/2 rounded-full bg-primary shadow-[0_0_0_4px_color-mix(in_oklab,var(--primary)_18%,transparent)]"
        style={{ left: `${pct}%` }}
      />
    </div>
  );
}
