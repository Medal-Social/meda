import { describe, expect, it } from 'vitest';
import { findFixedColors } from '../lib/color-rules.mjs';

const found = (line, file = 'src/timeline/lane.tsx') =>
  findFixedColors(file, line).map((violation) => violation.match);

describe('findFixedColors', () => {
  it.each([
    ["'bg-success-100 text-warning-700'", ['bg-success-100', 'text-warning-700']],
    ["'dark:hover:bg-brand-950/40'", ['bg-brand-950/40']],
    ["'border-l-amber-500'", ['border-l-amber-500']],
    ["'text-white'", ['text-white']],
    ["'bg-[var(--color-brand-600)]'", ['var(--color-brand-600']],
    // After a comma, but of color-mix(), not as another variable's fallback.
    [
      "'bg-[color-mix(in_oklab,var(--color-brand-500)_20%,transparent)]'",
      ['var(--color-brand-500'],
    ],
    ["'color-mix(in oklab, var(--color-brand-500) 20%, transparent)'", ['var(--color-brand-500']],
    ["'shadow-[0_0_8px_rgba(56,189,248,0.35)]'", ['rgba(56,189,248,0.35']],
    ["'bg-[#10b981]'", ['#10b981']],
    ["'dark:text-[oklch(0.6_0.1_160)]'", ['oklch(0.6_0.1_160']],
    ["style={{ color: 'hsl(160, 84%, 39%)' }}", ['hsl(160, 84%, 39%']],
  ])('rejects %s', (line, matches) => {
    expect(found(line)).toEqual(matches);
  });

  it.each([
    "'bg-success-soft text-success-text border-info/40 bg-fill'",
    "'text-sm shadow-lg text-balance border-2'",
    // A slot with a fixed fallback follows the theme that sets the slot.
    "'bg-[var(--fill,var(--color-brand-600))]'",
    "'border-[color-mix(in_oklab,var(--accent-ink,var(--color-brand-400))_26%,transparent)]'",
    "'var(--fill, var(--color-brand-600))'",
    "'bg-[color-mix(in_oklab,var(--soft)_45%,transparent)]'",
    'href="#pricing"',
    "'bg-black/40 shadow-[0_4px_12px_rgba(0,0,0,0.15)]'",
    '// success-700, not text-success-700',
    ' * for example bg-success-500',
  ])('allows %s', (line) => {
    expect(found(line)).toEqual([]);
  });

  it('allows a line whose reason is given on it or just above', () => {
    expect(found("'text-white' // fixed-color-ok: on a photo")).toEqual([]);
    expect(found("// fixed-color-ok: on a photo\n'text-white'\n'text-white'")).toHaveLength(1);
    expect(found("'text-white' // fixed-color-ok")).toHaveLength(1);
  });

  it('does not stretch a reason at the end of a line to the next one', () => {
    const map = "a: 'text-white', // fixed-color-ok: on a photo\nb: 'bg-success-100',";
    expect(found(map)).toEqual(['bg-success-100']);
  });

  it('allows color values, not classes, where the color is data', () => {
    const file = 'src/email-builder/block-registry.ts';
    expect(found("backgroundColor: '#4F46E5'", file)).toEqual([]);
    expect(found("'bg-success-100'", file)).toEqual(['bg-success-100']);
  });

  it('leaves the social network previews alone: they copy each network’s own colours', () => {
    expect(found("'bg-white'", 'src/post-preview/platforms/x.tsx')).toEqual([]);
  });
});
