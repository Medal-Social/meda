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

/**
 * Tailwind class tokens per kind. The fill is the kind's soft tint, half mixed
 * into the card, so a step reads as a card and hides what is under it.
 */
export const NODE_KIND_STYLES: Record<
  WorkflowNodeKind,
  { bg: string; border: string; icon: string }
> = {
  trigger: {
    bg: 'bg-[color-mix(in_oklab,var(--info-soft,var(--card)),var(--card)_55%)]',
    border: 'border-info/50',
    icon: 'text-info',
  },
  action: {
    bg: 'bg-[color-mix(in_oklab,var(--success-soft,var(--card)),var(--card)_55%)]',
    border: 'border-success/50',
    icon: 'text-success',
  },
  condition: {
    bg: 'bg-[color-mix(in_oklab,var(--soft,var(--card)),var(--card)_55%)]',
    border: 'border-accent-ink/40',
    icon: 'text-accent-ink',
  },
  delay: {
    bg: 'bg-[color-mix(in_oklab,var(--warning-soft,var(--card)),var(--card)_55%)]',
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
