/**
 * Slot classes that only the shell and its menus use. See `slot-classes.ts`; they
 * are apart from it so a site that loads one part of meda does not carry them.
 */

const SELECTED_INK = 'text-[var(--selected-foreground,var(--primary))]';

/** The halo around a chosen rail tile; it joins the tile once a theme sets `--selected`. */
export const SELECTED_RING =
  'ring-[color:var(--selected,color-mix(in_oklab,var(--primary)_60%,transparent))]';

/** A chosen row or chip, on a tint of the brand ink. */
export const SELECTED_TINT = `bg-[var(--selected,color-mix(in_oklab,var(--primary)_10%,transparent))] ${SELECTED_INK}`;
export const SELECTED_TINT_SOFT = `bg-[var(--selected,color-mix(in_oklab,var(--primary)_12%,transparent))] ${SELECTED_INK}`;
export const SELECTED_TINT_STRONG = `bg-[var(--selected,color-mix(in_oklab,var(--primary)_15%,transparent))] ${SELECTED_INK}`;

/** A chosen tab, on the neutral accent. */
export const SELECTED_ACCENT =
  'bg-[var(--selected,var(--accent))] text-[var(--selected-foreground,var(--accent-foreground))]';

/** Surface of a menu. */
export const RAISED = 'bg-[var(--raised,var(--popover))]';

/** Edge and shadow of a menu. The edge is part of `--overlay-shadow`, so no ring beside it. */
export const RAISED_SHADOW =
  'shadow-[shadow:var(--overlay-shadow,0_0_0_1px_color-mix(in_oklab,var(--foreground)_10%,transparent),0_4px_6px_-1px_rgb(0_0_0/0.1),0_2px_4px_-2px_rgb(0_0_0/0.1))]';
export const RAISED_SHADOW_LARGE =
  'shadow-[shadow:var(--overlay-shadow,0_0_0_1px_color-mix(in_oklab,var(--foreground)_10%,transparent),0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1))]';
