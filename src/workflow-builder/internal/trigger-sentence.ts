// open/meda/src/workflow-builder/internal/trigger-sentence.ts
import type { WorkflowNodeKind } from '../types.js';

/**
 * Returns a short human-readable description for a workflow node based on its
 * kind. Consumers can override per-node via `data.description`.
 */
export function getDefaultNodeSentence(kind: WorkflowNodeKind, label?: string): string {
  switch (kind) {
    case 'trigger':
      return label ? `When ${label.toLowerCase()}` : 'When event occurs';
    case 'action':
      return label ?? 'Run action';
    case 'condition':
      return label ?? 'Branch on condition';
    case 'delay':
      return label ?? 'Wait before continuing';
    case 'end':
      return label ?? 'End of workflow';
    default:
      return label ?? '';
  }
}

const TINTED_CARD = 'bg-card bg-[image:linear-gradient(var(--step-tint),var(--step-tint))]';

/**
 * Tailwind class tokens per kind. The fill is the kind's soft tint at 45 %
 * over a solid card. Two layers, not one mixed color: a soft tint can be
 * translucent (it is in dark mode), and a step has to hide what is under it.
 */
export const NODE_KIND_STYLES: Record<
  WorkflowNodeKind,
  { bg: string; border: string; icon: string }
> = {
  trigger: {
    bg: `${TINTED_CARD} [--step-tint:color-mix(in_oklab,var(--info-soft,color-mix(in_oklab,var(--info)_15%,transparent))_45%,transparent)]`,
    border: 'border-info/50',
    icon: 'text-info',
  },
  action: {
    bg: `${TINTED_CARD} [--step-tint:color-mix(in_oklab,var(--success-soft,color-mix(in_oklab,var(--success)_15%,transparent))_45%,transparent)]`,
    border: 'border-success/50',
    icon: 'text-success',
  },
  condition: {
    bg: `${TINTED_CARD} [--step-tint:color-mix(in_oklab,var(--soft,color-mix(in_oklab,var(--primary)_10%,transparent))_45%,transparent)]`,
    border: 'border-accent-ink/40',
    icon: 'text-accent-ink',
  },
  delay: {
    bg: `${TINTED_CARD} [--step-tint:color-mix(in_oklab,var(--warning-soft,color-mix(in_oklab,var(--warning)_15%,transparent))_45%,transparent)]`,
    border: 'border-warning/50',
    icon: 'text-warning',
  },
  end: {
    bg: 'bg-card',
    border: 'border-muted-foreground/40',
    icon: 'text-muted-foreground',
  },
};

export const NODE_WIDTH = 264;
export const NODE_HEIGHT = 80;
