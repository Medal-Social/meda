import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { RAISED_SHADOW } from '../../lib/slot-classes';
import { cn } from '../../lib/utils';
import { semanticTokens } from './tokens-registry';

const meaning = (name: string) =>
  semanticTokens.find((token) => token.name === name)?.description ?? '';

/** Slot names under a sample, each with its meaning. */
function Slot({ names, children }: { names: string[]; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[9rem_1fr] items-start gap-4 border-b border-border py-3 last:border-b-0">
      <div>{children}</div>
      <dl className="grid gap-1 text-xs">
        {names.map((name) => (
          <div key={name}>
            <dt className="inline font-mono text-foreground">--{name}</dt>{' '}
            <dd className="inline text-muted-foreground">{meaning(name)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const tile = 'flex h-10 w-full items-center justify-center rounded-md text-xs font-medium';

const STATUSES = [
  ['Success', 'bg-success', 'bg-success-soft text-success-text', 'success'],
  ['Warning', 'bg-warning', 'bg-warning-soft text-warning-text', 'warning'],
  ['Info', 'bg-info', 'bg-info-soft text-info-text', 'info'],
  ['Error', 'bg-destructive', 'bg-destructive-soft text-destructive-text', 'destructive'],
] as const;

function Samples() {
  return (
    <div className="rounded-lg border border-border bg-card px-4 text-foreground">
      <Slot names={['action', 'action-foreground']}>
        <div className={cn(tile, 'bg-action text-action-foreground')}>Main button</div>
      </Slot>
      <Slot names={['action-hover', 'action-hover-foreground']}>
        <div className={cn(tile, 'bg-action-hover text-action-hover-foreground')}>Pointed at</div>
      </Slot>
      <Slot names={['action-disabled']}>
        <div className={cn(tile, 'bg-action-disabled text-muted-foreground')}>Disabled</div>
      </Slot>
      <Slot names={['fill', 'fill-foreground', 'fill-edge']}>
        <div className="flex size-6 items-center justify-center rounded border border-fill-edge bg-fill text-fill-foreground">
          <Check className="size-4" aria-hidden="true" />
        </div>
      </Slot>
      <Slot names={['selected', 'selected-foreground']}>
        <div className={cn(tile, 'bg-selected font-semibold text-selected-foreground')}>Chosen</div>
      </Slot>
      <Slot names={['soft', 'soft-foreground']}>
        <div className={cn(tile, 'bg-soft text-soft-foreground')}>Chosen card</div>
      </Slot>
      <Slot names={['accent-ink']}>
        <div className={cn(tile, 'text-accent-ink')}>Accent</div>
      </Slot>
      <Slot names={['input-edge', 'input-fill']}>
        <div className={cn(tile, 'border border-input bg-input-fill/30')}>Field</div>
      </Slot>
      <Slot names={['raised']}>
        <div className={cn(tile, 'bg-raised', RAISED_SHADOW)}>Menu</div>
      </Slot>
      {STATUSES.map(([label, dot, soft, name]) => (
        <Slot key={name} names={[name, `${name}-soft`, `${name}-text`]}>
          <div className={cn(tile, 'gap-2', soft)}>
            <span className={cn('size-2 rounded-full', dot)} />
            {label}
          </div>
        </Slot>
      ))}
      <Slot names={['success-solid', 'destructive-solid', 'solid-foreground']}>
        <div className="grid gap-1">
          <div className={cn(tile, 'bg-success-solid text-solid-foreground')}>Approve</div>
          <div className={cn(tile, 'bg-destructive-solid text-solid-foreground')}>Delete</div>
        </div>
      </Slot>
    </div>
  );
}

/** Every slot with a sample and its meaning: the toolbar's mode beside dark. */
export function ColorSlots() {
  return (
    <div className="grid gap-6 bg-background p-6 lg:grid-cols-2">
      <Samples />
      <div data-mode="dark" className="bg-background">
        <Samples />
      </div>
    </div>
  );
}
