/**
 * `ACTION` from `lib/slot-classes.ts`, repeated here. Marketing has no stylesheet of
 * its own: a site scans `dist/marketing`, and Tailwind only generates the classes it
 * finds there. A test holds the two equal.
 */
export const ACTION =
  'bg-[var(--action,var(--primary))] text-[color:var(--meda-action-label,var(--action-foreground,var(--primary-foreground)))] hover:bg-[var(--action-hover,color-mix(in_oklab,var(--action,var(--primary))_90%,transparent))] hover:[--meda-action-label:var(--action-hover-foreground)]';
