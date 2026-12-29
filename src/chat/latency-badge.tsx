export type LatencyKind = 'stt' | 'claude' | 'tts';

export interface LatencyBadgeProps {
  kind: LatencyKind;
  ms: number;
  className?: string;
}

// The label takes the `-text` inks, which clear WCAG AA (4.5:1) at 11px on a
// card. The bar segments keep the plain status colors, which do not.
const KIND: Record<LatencyKind, { label: string; tone: string }> = {
  stt: { label: 'STT', tone: 'text-info-text' },
  claude: { label: 'Claude', tone: 'text-primary' },
  tts: { label: 'TTS', tone: 'text-success-text' },
};

function fmt(ms: number): string {
  if (ms >= 1000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.round(ms)}ms`;
}

export function LatencyBadge({ kind, ms, className }: LatencyBadgeProps) {
  const meta = KIND[kind];
  return (
    <span
      data-kind={kind}
      className={[
        'inline-flex items-center gap-1.5 text-[11px] tabular-nums',
        meta.tone,
        className ?? '',
      ].join(' ')}
    >
      <span aria-hidden="true" className="size-1 rounded-full bg-current" />
      {meta.label} <span data-chromatic="ignore">{fmt(ms)}</span>
    </span>
  );
}
