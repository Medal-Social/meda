/**
 * Classes for slots whose look before the slot existed was not one other slot.
 * Each reads the slot first and keeps that earlier look while it is unset.
 *
 * The `color:` and `shadow:` hints tell `cn` what the value is; without them it
 * takes a ring color for a ring width and drops one of the two.
 *
 * They spell out `var()` instead of a `bg-selected` utility because the shell is
 * also used by hosts with their own Tailwind theme, which do not load bridge.css.
 */

const SELECTED_INK = 'text-[var(--selected-foreground,var(--primary))]';

/** A chosen option drawn as a filled tile or segment. */
export const SELECTED_SOLID =
  'bg-[var(--selected,var(--primary))] text-[var(--selected-foreground,var(--primary-foreground))]';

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

/** Edge and shadow of a menu. The edge is part of `--overlay-shadow`, so no ring beside it. */
export const RAISED_SHADOW =
  'shadow-[shadow:var(--overlay-shadow,0_0_0_1px_color-mix(in_oklab,var(--foreground)_10%,transparent),0_4px_6px_-1px_rgb(0_0_0/0.1),0_2px_4px_-2px_rgb(0_0_0/0.1))]';
export const RAISED_SHADOW_LARGE =
  'shadow-[shadow:var(--overlay-shadow,0_0_0_1px_color-mix(in_oklab,var(--foreground)_10%,transparent),0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1))]';
