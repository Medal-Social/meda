/**
 * Typed token registry mirroring src/styles/tokens.css.
 *
 * The CSS file remains the runtime source of truth; this registry gives
 * Storybook docs a stable, typed list to render.
 */

export type RampStop =
  | '50'
  | '100'
  | '200'
  | '300'
  | '400'
  | '500'
  | '600'
  | '700'
  | '800'
  | '900'
  | '950';

export const colorPrimitives = {
  brand: ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'],
  neutral: ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'],
  error: ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900'],
  info: ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900'],
  success: ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900'],
  warning: ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900'],
} as const satisfies Record<string, readonly RampStop[]>;

export type SemanticToken = {
  name: string;
  group: 'shape' | 'action' | 'status' | 'sidebar' | 'chart' | 'text';
  description: string;
  /** What an optional slot paints while nothing sets it, as bridge.css has it. */
  fallback?: string;
  /** A `box-shadow` value, not a color. */
  shadow?: true;
};

export const semanticTokens: SemanticToken[] = [
  { name: 'background', group: 'shape', description: 'Default page canvas.' },
  { name: 'foreground', group: 'shape', description: 'Default text on background.' },
  { name: 'card', group: 'shape', description: 'Surface for elevated content.' },
  { name: 'card-foreground', group: 'shape', description: 'Text on card surfaces.' },
  { name: 'popover', group: 'shape', description: 'Floating menu surface.' },
  { name: 'popover-foreground', group: 'shape', description: 'Text on popovers.' },
  {
    name: 'raised',
    group: 'shape',
    description: 'A menu, a layer above a card. Unset: popover.',
    fallback: 'var(--popover)',
  },
  {
    name: 'overlay-shadow',
    group: 'shape',
    shadow: true,
    description:
      'Edge and shadow of a menu, in one box-shadow value. It replaces both, so include the edge (0 0 0 1px …). Unset: a 1px edge and a small shadow.',
    fallback:
      '0 0 0 1px color-mix(in oklab, var(--foreground) 10%, transparent), 0 4px 6px -1px rgb(0 0 0/0.1), 0 2px 4px -2px rgb(0 0 0/0.1)',
  },
  {
    name: 'selected',
    group: 'shape',
    description: 'A chosen place or option, neutral. Unset: accent, or the look the component had.',
    fallback: 'var(--accent)',
  },
  {
    name: 'selected-foreground',
    group: 'shape',
    description: 'Text on selected.',
    fallback: 'var(--accent-foreground)',
  },
  {
    name: 'soft',
    group: 'shape',
    description:
      'A quiet brand tint: a chosen card, an icon tile. Keep ordinary text readable on it. Unset: 5 or 10 % primary.',
    fallback: 'color-mix(in oklab, var(--primary) 10%, transparent)',
  },
  {
    name: 'soft-foreground',
    group: 'shape',
    description:
      'Brand ink on soft, as in an icon tile. Ordinary text there stays foreground. Unset: primary.',
    fallback: 'var(--primary)',
  },
  { name: 'primary', group: 'shape', description: 'Primary action and brand emphasis.' },
  { name: 'primary-foreground', group: 'shape', description: 'Text on primary surfaces.' },
  { name: 'secondary', group: 'shape', description: 'Secondary action surface.' },
  { name: 'secondary-foreground', group: 'shape', description: 'Text on secondary surfaces.' },
  { name: 'muted', group: 'shape', description: 'Low-emphasis surface.' },
  { name: 'muted-foreground', group: 'shape', description: 'Low-emphasis text.' },
  { name: 'accent', group: 'shape', description: 'Hover and focus accent surface.' },
  { name: 'accent-foreground', group: 'shape', description: 'Text on accent surfaces.' },
  { name: 'destructive', group: 'shape', description: 'Destructive action emphasis.' },
  { name: 'destructive-foreground', group: 'shape', description: 'Text on destructive surfaces.' },
  { name: 'border', group: 'shape', description: 'Default border for cards and inputs.' },
  { name: 'input', group: 'shape', description: 'Input field border.' },
  {
    name: 'input-edge',
    group: 'shape',
    description: 'The edge of a form control. A theme should give it 3:1. Unset: input.',
    fallback: 'var(--input)',
  },
  {
    name: 'input-fill',
    group: 'shape',
    description: 'The tint inside a form control. Unset: input.',
    fallback: 'var(--input)',
  },
  { name: 'ring', group: 'shape', description: 'Focus-visible ring color.' },
  {
    name: 'fill',
    group: 'action',
    description: 'A control that is on: a ticked box, a switch. Unset: primary.',
    fallback: 'var(--primary)',
  },
  {
    name: 'fill-foreground',
    group: 'action',
    description: 'The mark on fill. Unset: primary-foreground.',
    fallback: 'var(--primary-foreground)',
  },
  {
    name: 'fill-edge',
    group: 'action',
    description: 'The edge of fill, lighter where fill is under 3:1. Unset: fill.',
    fallback: 'var(--fill, var(--primary))',
  },
  {
    name: 'action',
    group: 'action',
    description: 'The main button. Unset: primary.',
    fallback: 'var(--primary)',
  },
  {
    name: 'action-foreground',
    group: 'action',
    description: 'Label of the main button. Unset: primary-foreground.',
    fallback: 'var(--primary-foreground)',
  },
  {
    name: 'action-hover',
    group: 'action',
    description: 'The main button, pointed at. Unset: 90 % action.',
    fallback: 'color-mix(in oklab, var(--action, var(--primary)) 90%, transparent)',
  },
  {
    name: 'action-hover-foreground',
    group: 'action',
    description: 'Its label then. Set it together with action-hover.',
    fallback: 'var(--action-foreground, var(--primary-foreground))',
  },
  { name: 'success', group: 'status', description: 'Success as an icon, dot or line.' },
  { name: 'success-foreground', group: 'status', description: 'Text on success.' },
  { name: 'success-soft', group: 'status', description: 'Success tint behind success-text.' },
  {
    name: 'success-text',
    group: 'status',
    description: 'Success as text, on a card or on success-soft.',
  },
  { name: 'success-solid', group: 'status', description: 'Success fill under solid-foreground.' },
  { name: 'warning', group: 'status', description: 'Warning as an icon, dot or line.' },
  { name: 'warning-foreground', group: 'status', description: 'Text on warning.' },
  { name: 'warning-soft', group: 'status', description: 'Warning tint behind warning-text.' },
  {
    name: 'warning-text',
    group: 'status',
    description: 'Warning as text, on a card or on warning-soft.',
  },
  { name: 'info', group: 'status', description: 'Info as an icon, dot or line.' },
  { name: 'info-foreground', group: 'status', description: 'Text on info.' },
  { name: 'info-soft', group: 'status', description: 'Info tint behind info-text.' },
  { name: 'info-text', group: 'status', description: 'Info as text, on a card or on info-soft.' },
  { name: 'danger', group: 'status', description: 'Older name of destructive.' },
  { name: 'solid-foreground', group: 'status', description: 'Label on the solid fills. White.' },
  { name: 'sidebar', group: 'sidebar', description: 'Sidebar background.' },
  { name: 'sidebar-foreground', group: 'sidebar', description: 'Sidebar default text.' },
  { name: 'sidebar-primary', group: 'sidebar', description: 'Active sidebar item.' },
  { name: 'sidebar-primary-foreground', group: 'sidebar', description: 'Text on sidebar-primary.' },
  { name: 'sidebar-accent', group: 'sidebar', description: 'Sidebar hover accent.' },
  { name: 'sidebar-accent-foreground', group: 'sidebar', description: 'Text on sidebar-accent.' },
  { name: 'sidebar-border', group: 'sidebar', description: 'Sidebar divider.' },
  { name: 'sidebar-ring', group: 'sidebar', description: 'Sidebar focus ring.' },
  { name: 'chart-1', group: 'chart', description: 'Chart series 1.' },
  { name: 'chart-2', group: 'chart', description: 'Chart series 2.' },
  { name: 'chart-3', group: 'chart', description: 'Chart series 3.' },
  { name: 'chart-4', group: 'chart', description: 'Chart series 4.' },
  { name: 'chart-5', group: 'chart', description: 'Chart series 5.' },
  { name: 'text-primary', group: 'text', description: 'Primary text color.' },
  { name: 'text-secondary', group: 'text', description: 'Secondary text color.' },
  { name: 'text-muted', group: 'text', description: 'Muted metadata text.' },
  { name: 'text-link', group: 'text', description: 'Link text color.' },
  { name: 'highlight-foreground', group: 'text', description: 'Highlighted text.' },
  {
    name: 'accent-ink',
    group: 'text',
    description: 'The brand accent as text, icon or line. Unset: highlight-foreground.',
    fallback: 'var(--highlight-foreground, var(--primary))',
  },
];

export type ShellToken = { name: string; description: string };

export const shellTokens: ShellToken[] = [
  { name: 'shell-header', description: 'Top header background.' },
  { name: 'shell-rail', description: 'Icon rail background.' },
  { name: 'shell-context', description: 'Context rail background.' },
  { name: 'shell-main', description: 'Main content background.' },
  { name: 'shell-panel', description: 'Right panel background.' },
  { name: 'shell-border', description: 'Shell-region dividers.' },
  { name: 'shell-shadow', description: 'Default elevation for floating shell surfaces.' },
];

export type ScaleToken = { name: string; px: number; cssVar: string };

export const spacingTokens: ScaleToken[] = [
  { name: 'xs', px: 4, cssVar: '--spacing-xs' },
  { name: 'sm', px: 8, cssVar: '--spacing-sm' },
  { name: 'md', px: 12, cssVar: '--spacing-md' },
  { name: 'lg', px: 16, cssVar: '--spacing-lg' },
  { name: 'xl', px: 24, cssVar: '--spacing-xl' },
  { name: '2xl', px: 32, cssVar: '--spacing-2xl' },
  { name: '3xl', px: 48, cssVar: '--spacing-3xl' },
  { name: '4xl', px: 64, cssVar: '--spacing-4xl' },
];

export const radiusTokens: { name: string; value: string; cssVar: string }[] = [
  { name: 'sm', value: '4px', cssVar: '--radius-sm' },
  { name: 'md', value: '6px', cssVar: '--radius-md' },
  { name: 'lg', value: '8px', cssVar: '--radius-lg' },
  { name: 'xl', value: '12px', cssVar: '--radius-xl' },
  { name: '2xl', value: '16px', cssVar: '--radius-2xl' },
  { name: '3xl', value: '20px', cssVar: '--radius-3xl' },
  { name: '4xl', value: '24px', cssVar: '--radius-4xl' },
  { name: 'full', value: '9999px', cssVar: '--radius-full' },
];

export const motionTokens: { name: string; duration: string; cssVar: string; usage: string }[] = [
  { name: 'fast', duration: '140ms', cssVar: '--motion-fast', usage: 'Hover and press states.' },
  {
    name: 'default',
    duration: '200ms',
    cssVar: '--motion-default',
    usage: 'Standard transitions.',
  },
  {
    name: 'panel',
    duration: '240ms',
    cssVar: '--motion-panel',
    usage: 'Unused by the shell panels, which snap; kept for API compatibility.',
  },
  {
    name: 'fullscreen',
    duration: '280ms',
    cssVar: '--motion-fullscreen',
    usage: 'Fullscreen overlays.',
  },
];

export const zIndexTokens: { name: string; value: string; usage: string }[] = [
  { name: 'shell-header', value: '40', usage: 'Top header bar.' },
  { name: 'shell-panel', value: '45', usage: 'Right panel above main content.' },
  { name: 'shell-fullscreen', value: '60', usage: 'Fullscreen overlay above panels.' },
];

export type ShadowToken = { name: string; value: string; cssVar: string; usage: string };

export const shadowTokens: ShadowToken[] = [
  {
    name: 'shell-shadow',
    value: '0 4px 12px hsl(0 0% 0% / 0.04)',
    cssVar: '--shell-shadow',
    usage: 'Default shell-region elevation. Dark mode uses a heavier value.',
  },
];

export const typographyTokens = {
  family: {
    sans: '"Geist", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    mono: '"Geist Mono", "SF Mono", "Fira Code", monospace',
  },
  sizes: [
    { name: 'display', cssVar: '--font-size-display', px: 36, usage: 'Display headline.' },
    { name: 'h1', cssVar: '--font-size-h1', px: 30, usage: 'Page title.' },
    { name: 'h2', cssVar: '--font-size-h2', px: 24, usage: 'Section heading.' },
    { name: 'h3', cssVar: '--font-size-h3', px: 20, usage: 'Subsection heading.' },
    { name: 'h4', cssVar: '--font-size-h4', px: 18, usage: 'Card heading.' },
    { name: 'body-lg', cssVar: '--font-size-body-lg', px: 16, usage: 'Lead paragraph.' },
    { name: 'body', cssVar: '--font-size-body', px: 14, usage: 'Default body text.' },
    { name: 'body-sm', cssVar: '--font-size-body-sm', px: 13, usage: 'Compact body text.' },
    { name: 'caption', cssVar: '--font-size-caption', px: 11, usage: 'Caption text.' },
    { name: 'overline', cssVar: '--font-size-overline', px: 10, usage: 'Overline label.' },
  ],
  weights: [
    { name: 'regular', value: 400 },
    { name: 'medium', value: 500 },
    { name: 'semibold', value: 600 },
    { name: 'bold', value: 700 },
  ],
};
