import { describe, expect, it } from 'vitest';
import { semanticTokens, shellTokens } from '../../../src/__stories__/foundations/tokens-registry';
import { RAISED, RAISED_SHADOW } from '../../../src/lib/shell-slot-classes';
import { ACTION } from '../../../src/lib/slot-classes';
import { NODE_KIND_STYLES } from '../../../src/workflow-builder/internal/trigger-sentence';
import type { WorkflowNodeKind } from '../../../src/workflow-builder/types';
import releasedNames from '../../fixtures/token-names-3.22.0.json';
import {
  bridgeColors,
  componentSource,
  contrast,
  defaultSlots,
  evaluate,
  type Mode,
  over,
  type Slots,
  utilityColor,
} from '../../helpers/color-slots';

const MODES: Mode[] = ['light', 'dark'];

/** Slots a host may leave unset, with the slot each one then takes. */
const FALLBACKS: [slot: string, fallback: string][] = [
  ['raised', 'popover'],
  ['fill', 'primary'],
  ['fill-foreground', 'primary-foreground'],
  ['fill-edge', 'primary'],
  ['accent-ink', 'highlight-foreground'],
  ['selected', 'accent'],
  ['selected-foreground', 'accent-foreground'],
  ['action', 'primary'],
  ['action-foreground', 'primary-foreground'],
  ['action-hover-foreground', 'primary-foreground'],
  ['input-fill', 'input'],
];

describe('colour slots', () => {
  it('keeps every token name 3.22.0 shipped', () => {
    const now = defaultSlots('dark');
    expect(releasedNames.filter((name) => !(name in now))).toEqual([]);
  });

  it.each(FALLBACKS)('--%s falls back to --%s, and follows it inside a scope', (slot, fallback) => {
    for (const mode of MODES) {
      // Not declared on :root: an alias there would resolve once, at the root,
      // and a theme scoped to a subtree would never reach it.
      expect(defaultSlots(mode)).not.toHaveProperty(`--${slot}`);
      const scoped = { ...defaultSlots(mode), [`--${fallback}`]: '#123456' };
      expect(utilityColor(slot, scoped)).toEqual({ r: 0x12, g: 0x34, b: 0x56, a: 1 });
    }
  });

  it.each([...FALLBACKS.map(([slot]) => slot), 'action-hover', 'soft', 'soft-foreground'])(
    '--%s wins over its fallback once a theme sets it',
    (slot) => {
      const themed = { ...defaultSlots('light'), [`--${slot}`]: '#123456' };
      expect(utilityColor(slot, themed)).toEqual({ r: 0x12, g: 0x34, b: 0x56, a: 1 });
    }
  );

  it('hovers the main button as before: 90 % of its own fill', () => {
    const slots = defaultSlots('light');
    expect(utilityColor('action-hover', slots)).toEqual({
      ...utilityColor('primary', slots),
      a: 0.9,
    });
  });

  describe('main button label', () => {
    const ink = /text-\[color:(\S+)\]/.exec(ACTION)?.[1] ?? '';
    const [, name = '', hovered = ''] = /hover:\[(--[\w-]+):(\S+)\]/.exec(ACTION) ?? [];
    const label = (theme: Slots, hover: boolean) => {
      const slots = { ...defaultSlots('light'), ...theme };
      return evaluate(ink, hover ? { ...slots, [name]: hovered } : slots)?.g;
    };

    it('stays the same on hover while the theme sets no hover label', () => {
      const theme = { '--action-foreground': '#123456' };
      expect(label(theme, false)).toBe(0x34);
      expect(label(theme, true)).toBe(0x34);
    });

    it('takes the hover label once the theme sets one', () => {
      const theme = { '--action-foreground': '#123456', '--action-hover-foreground': '#654321' };
      expect(label(theme, false)).toBe(0x34);
      expect(label(theme, true)).toBe(0x43);
    });
  });

  it('paints a menu with --raised, and with --popover while it is unset', () => {
    const surface = /bg-\[(\S+)\]/.exec(RAISED)?.[1] ?? '';
    const slots = defaultSlots('light');
    expect(evaluate(surface, slots)).toEqual(utilityColor('popover', slots));
    expect(evaluate(surface, { ...slots, '--raised': '#123456' })?.g).toBe(0x34);
  });

  it('draws a control edge from --input-edge when set, from --input otherwise', () => {
    const slots = defaultSlots('light');
    expect(utilityColor('input', slots)).toEqual(evaluate('var(--input)', slots));
    expect(utilityColor('input', { ...slots, '--input-edge': '#123456' }).g).toBe(0x34);
  });

  it.each(['success', 'warning', 'info'])(
    'a site with only --%s still gets a soft tint and readable ink',
    (status) => {
      const site: Slots = { [`--${status}`]: '#0a6758' };
      expect(utilityColor(`${status}-text`, site).g).toBe(0x67);
      expect(utilityColor(`${status}-soft`, site).a).toBeLessThan(0.2);
    }
  );

  it('has a component behind every new slot, so setting one always does something', () => {
    const source = componentSource();
    const unused = semanticTokens
      .filter(({ name }) => !releasedNames.includes(`--${name}`))
      .filter(({ name }) => !new RegExp(`-${name}(?![\\w-])`).test(source));
    expect(unused.map(({ name }) => name)).toEqual([]);
  });

  // `/primitives` is also used by hosts with their own Tailwind theme and no
  // bridge.css: a utility of a new slot would generate nothing there.
  it('paints the primitives without a utility that only bridge.css has', () => {
    const added = semanticTokens
      .map(({ name }) => name)
      .filter((name) => !releasedNames.includes(`--${name}`));
    const utility = new RegExp(
      `(?<![\\w-])(?:bg|text|border|ring)-(?:${added.join('|')})(?![\\w-])`,
      'g'
    );
    const source = componentSource(
      /^(?:primitives|components\/ui)\/|^lib\/(?:shell-)?slot-classes/
    );
    expect(source).toContain('--fill');
    expect(source.match(utility)).toBeNull();
  });

  it('gives a workflow step the soft tint bridge.css would', () => {
    const slots: [WorkflowNodeKind, string][] = [
      ['trigger', 'info-soft'],
      ['action', 'success-soft'],
      ['delay', 'warning-soft'],
      ['condition', 'soft'],
    ];
    for (const [kind, slot] of slots) {
      const spelled = bridgeColors()[slot].replace(/, /g, ',').replace(/ /g, '_');
      expect(NODE_KIND_STYLES[kind].bg).toContain(`color-mix(in_oklab,${spelled}_45%,transparent)`);
    }
  });

  it('documents every colour utility the bridge maps', () => {
    const documented = new Set(
      [...semanticTokens, ...shellTokens].map((token) => token.name as string)
    );
    expect(Object.keys(bridgeColors()).filter((name) => !documented.has(name))).toEqual([]);
  });
});

/** [ink, surface it sits on, minimum]. 4.5 is text; 3 is an icon, an edge or a filled shape. */
const PAIRS: [ink: string, surface: string, min: number][] = [
  ...['background', 'card', 'popover', 'raised', 'muted', 'accent', 'selected'].map(
    (surface): [string, string, number] => ['foreground', surface, 7]
  ),
  ...['background', 'card', 'popover', 'muted'].map((surface): [string, string, number] => [
    'muted-foreground',
    surface,
    4.5,
  ]),
  ['card-foreground', 'card', 7],
  ['popover-foreground', 'popover', 7],
  ['accent-foreground', 'accent', 4.5],
  ['selected-foreground', 'selected', 4.5],
  ['soft-foreground', 'soft', 4.5],
  ['foreground', 'soft', 7],
  ['muted-foreground', 'soft', 4.5],
  ['secondary-foreground', 'secondary', 4.5],
  ['primary', 'card', 4.5],
  ['primary-foreground', 'primary', 4.5],
  ['fill-foreground', 'fill', 4.5],
  ['fill-edge', 'card', 3],
  ['accent-ink', 'card', 4.5],
  ['action-foreground', 'action', 4.5],
  ['action-hover-foreground', 'action-hover', 4.5],
  ['action', 'card', 3],
  ['ring', 'card', 3],
  ['sidebar-foreground', 'sidebar', 7],
  ['sidebar-accent-foreground', 'sidebar-accent', 4.5],
  ['sidebar-primary-foreground', 'sidebar-primary', 4.5],
  ...['shell-header', 'shell-rail', 'shell-context', 'shell-main', 'shell-panel'].flatMap(
    (surface): [string, string, number][] => [
      ['foreground', surface, 7],
      ['muted-foreground', surface, 4.5],
    ]
  ),
  ...['success', 'warning', 'info'].flatMap((status): [string, string, number][] => [
    [`${status}-text`, `${status}-soft`, 4.5],
    [`${status}-text`, 'card', 4.5],
  ]),
  ...['success', 'warning', 'info', 'destructive'].flatMap((status): [string, string, number][] => [
    [`${status}-foreground`, status, 4.5],
    [status, 'card', 3],
  ]),
  ['solid-foreground', 'success-solid', 4.5],
  ['success-solid', 'card', 3],
];

describe('slot registry', () => {
  it('states the shadow a menu has while --overlay-shadow is unset', () => {
    const token = semanticTokens.find(({ name }) => name === 'overlay-shadow');
    const spelled = token?.fallback?.replace(/, /g, ',').replace(/ /g, '_');
    expect(RAISED_SHADOW).toBe(`shadow-[shadow:var(--overlay-shadow,${spelled})]`);
  });

  it('states the fallback bridge.css has for every optional slot', () => {
    const slots = defaultSlots('light');
    const optional = semanticTokens.filter(
      (token) => !token.shadow && !(`--${token.name}` in slots)
    );
    expect(optional).toHaveLength(15);
    for (const { name, fallback = '' } of optional) {
      const utility = name === 'input-edge' ? 'input' : name;
      expect(bridgeColors()[utility], name).toBe(`var(--${name}, ${fallback})`);
    }
  });
});

describe.each(MODES)('default contrast, %s', (mode) => {
  const slots = defaultSlots(mode);
  // A translucent surface shows whatever is under it: check it on both.
  const under = ['background', 'card'].map((name) => utilityColor(name, slots));

  it.each(PAIRS)('%s on %s is at least %d:1', (ink, surface, min) => {
    for (const base of under) {
      const back = over(utilityColor(surface, slots), base);
      const front = over(utilityColor(ink, slots), back);
      expect(contrast(front, back)).toBeGreaterThanOrEqual(min);
    }
  });
});
