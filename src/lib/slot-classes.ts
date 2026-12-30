/**
 * Classes for slots whose look before the slot existed was not one other slot.
 * Each reads the slot first and keeps that earlier look while it is unset.
 *
 * The `color:` and `shadow:` hints tell `cn` what the value is; without them it
 * takes a ring color for a ring width and drops one of the two.
 *
 * They spell out `var()` instead of a `bg-selected` utility because the shell
 * and the primitives are also used by hosts with their own Tailwind theme, which do
 * not load bridge.css.
 *
 * Every sheet for one part of meda (`primitives.css`, `booking.css`, ...) scans this
 * file, so keep it to what those parts use; the shell and the menus have their own
 * in `shell-slot-classes.ts`.
 */

/**
 * The main button. On hover its label reads `--action-hover-foreground` through a
 * private variable, so it keeps `--action-foreground` when a theme sets no hover
 * label (pointing that slot at an unset one would drop to `--primary-foreground`),
 * and a consumer's own text color stays, which a `hover:text-*` class would beat.
 */
export const ACTION =
  'bg-[var(--action,var(--primary))] text-[color:var(--meda-action-label,var(--action-foreground,var(--primary-foreground)))] hover:bg-[var(--action-hover,color-mix(in_oklab,var(--action,var(--primary))_90%,transparent))] hover:[--meda-action-label:var(--action-hover-foreground)]';

/** A chosen option drawn as a filled tile or segment. */
export const SELECTED_SOLID =
  'bg-[var(--selected,var(--primary))] text-[var(--selected-foreground,var(--primary-foreground))]';
