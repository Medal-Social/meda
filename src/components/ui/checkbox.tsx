'use client';

import { Checkbox as CheckboxPrimitive } from '@base-ui/react/checkbox';
import { CheckIcon, MinusIcon } from 'lucide-react';
import { cn } from '../../lib/utils.js';

interface CheckboxProps extends CheckboxPrimitive.Root.Props {
  /** Show indeterminate (mixed) state - a dash instead of checkmark */
  indeterminate?: boolean;
}

function Checkbox({ className, indeterminate, ...props }: CheckboxProps) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      indeterminate={indeterminate}
      className={cn(
        'peer relative flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-input outline-none transition-colors after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 group-has-disabled/field:opacity-50 aria-invalid:border-destructive aria-invalid:ring-[3px] aria-invalid:ring-destructive/20 aria-invalid:aria-checked:border-[color:var(--fill-edge,var(--fill,var(--primary)))] data-checked:border-[color:var(--fill-edge,var(--fill,var(--primary)))] data-checked:bg-[var(--fill,var(--primary))] data-checked:text-[color:var(--fill-foreground,var(--primary-foreground))] dark:bg-[color-mix(in_oklab,var(--input-fill,var(--input))_30%,transparent)] dark:data-checked:bg-[var(--fill,var(--primary))] dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40',
        indeterminate &&
          'border-[color:var(--fill-edge,var(--fill,var(--primary)))] bg-[var(--fill,var(--primary))] text-[color:var(--fill-foreground,var(--primary-foreground))]',
        className
      )}
      {...props}
    >
      {indeterminate ? (
        <span className="grid place-content-center text-current [&>svg]:size-3.5">
          <MinusIcon />
        </span>
      ) : (
        <CheckboxPrimitive.Indicator
          data-slot="checkbox-indicator"
          className="grid place-content-center text-current transition-none [&>svg]:size-3.5"
        >
          <CheckIcon />
        </CheckboxPrimitive.Indicator>
      )}
    </CheckboxPrimitive.Root>
  );
}

export type { CheckboxProps };
export { Checkbox };
