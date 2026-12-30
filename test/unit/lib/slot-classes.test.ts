import { describe, expect, it } from 'vitest';
import { CHOSEN_CARD } from '../../../src/booking/internal/chosen-card';
import * as shellSlotClasses from '../../../src/lib/shell-slot-classes';
import * as slotClasses from '../../../src/lib/slot-classes';
import { cn } from '../../../src/lib/utils';
import { ACTION as MARKETING_ACTION } from '../../../src/marketing/internal/action';

const { SELECTED_SOLID } = slotClasses;
const { RAISED_SHADOW, RAISED_SHADOW_LARGE, SELECTED_RING } = shellSlotClasses;

describe('slot classes', () => {
  it.each(Object.entries({ ...slotClasses, ...shellSlotClasses, CHOSEN_CARD }))(
    '%s survives cn on its own',
    (_name, classes) => {
      expect(cn(classes)).toBe(classes);
    }
  );

  it('keeps the ring width beside the ring color', () => {
    expect(cn(SELECTED_RING, 'ring-2')).toBe(`${SELECTED_RING} ring-2`);
  });

  it('lets a consumer keep its own label color on the main button', () => {
    const classes = cn(slotClasses.ACTION, 'text-foreground').split(' ');
    expect(classes).toContain('text-foreground');
    expect(classes.filter((name) => name.startsWith('text-'))).toHaveLength(1);
  });

  it('keeps the marketing copy of the main button the same', () => {
    expect(MARKETING_ACTION).toBe(slotClasses.ACTION);
  });

  it('gives way to a class the consumer passes', () => {
    expect(cn(RAISED_SHADOW, 'shadow-none')).toBe('shadow-none');
    expect(cn(RAISED_SHADOW, RAISED_SHADOW_LARGE)).toBe(RAISED_SHADOW_LARGE);
    expect(cn(SELECTED_SOLID, 'bg-secondary text-foreground')).toBe('bg-secondary text-foreground');
  });
});
