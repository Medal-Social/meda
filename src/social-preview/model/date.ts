/**
 * The time a preview prints beside the account name. A draft reads «Just
 * now»: that is how it will look the moment it goes out. A scheduled post
 * shows the day and time it is booked for (even once that has passed), and a
 * published one the time it went out: relative while it is recent («3h»), as
 * a date after a week.
 */

import type { ResolvedPreviewConfig } from '../config.js';
import type { PreviewDate } from '../types.js';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

type DateConfig = Pick<ResolvedPreviewConfig, 'formatters' | 'locale' | 'texts'>;

/** `Intl` throws on an instant it cannot draw. */
function isValidInstant(instant: number): boolean {
  return Number.isFinite(new Date(instant).getTime());
}

/** The instant a preview reads as posted at. */
export function previewInstant(date: PreviewDate, now: number): number {
  return date.kind === 'now' || !isValidInstant(date.at) ? now : date.at;
}

export function formatPreviewDate(
  date: PreviewDate,
  now: number,
  { formatters, locale, texts }: DateConfig
): string {
  if (date.kind === 'now' || !isValidInstant(date.at)) return texts.now;
  const age = now - date.at;
  // A post published after the preview opened is «now», not in the future.
  // Only a post that went out reads «3h»: a scheduled one past its slot (failed,
  // paused, still queued) keeps its booked day and time.
  if (date.kind === 'published' && age < WEEK_MS) {
    return formatters.relative(date.at, now, locale);
  }
  // Through the app's formatter, so the year is that of the zone it writes in.
  const year = (instant: number) => formatters.date(instant, { year: 'numeric' }, locale);
  const sameYear = year(date.at) === year(now);
  return formatters.date(
    date.at,
    {
      day: 'numeric',
      month: 'short',
      ...(sameYear ? {} : { year: 'numeric' }),
      ...(date.kind === 'scheduled' ? { hour: 'numeric', minute: '2-digit' } : {}),
    },
    locale
  );
}

/** A clock time («10:00»), for chat apps that print the time of a message. */
export function formatPreviewClock(
  date: PreviewDate,
  now: number,
  { formatters, locale }: DateConfig
): string {
  return formatters.date(previewInstant(date, now), { hour: 'numeric', minute: '2-digit' }, locale);
}

/** «1 day left» under a poll, never more than there is. */
export function pollTimeLeft(minutes: number, { formatters, locale, texts }: DateConfig): string {
  let duration: Parameters<typeof formatters.duration>[0] = { minutes };
  if (minutes >= 24 * 60) duration = { days: Math.floor(minutes / (24 * 60)) };
  else if (minutes >= 60) duration = { hours: Math.floor(minutes / 60) };
  return texts.poll.timeLeft(formatters.duration(duration, locale));
}
