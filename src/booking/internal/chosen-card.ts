/**
 * A chosen card, on a lighter tint than `bg-soft` while no theme sets `--soft`.
 * Its text stays `--foreground` and `--muted-foreground`, so a theme keeps both
 * readable on `--soft`. `--soft-foreground` is brand ink, not the card's text.
 */
export const CHOSEN_CARD = 'bg-[var(--soft,color-mix(in_oklab,var(--primary)_5%,transparent))]';
