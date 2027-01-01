/** Dates, numbers and durations as `Intl` writes them. An app with its own passes those. */

export interface PreviewDuration {
  days?: number;
  hours?: number;
  minutes?: number;
}

export interface PreviewFormatters {
  date: (instant: number, options: Intl.DateTimeFormatOptions, locale: string) => string;
  /** How long ago `instant` was, in its shortest form: «3h ago». */
  relative: (instant: number, now: number, locale: string) => string;
  number: (value: number, locale: string) => string;
  /** One unit, written out: «3 days». */
  duration: (duration: PreviewDuration, locale: string) => string;
}

const MINUTE = 60_000;

export const DEFAULT_PREVIEW_FORMATTERS: PreviewFormatters = {
  date: (instant, options, locale) => new Intl.DateTimeFormat(locale, options).format(instant),
  relative: (instant, now, locale) => {
    const minutes = Math.floor(Math.max(0, now - instant) / MINUTE);
    if (minutes < 1) {
      return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(0, 'second');
    }
    const format = new Intl.RelativeTimeFormat(locale, { style: 'narrow' });
    if (minutes < 60) return format.format(-minutes, 'minute');
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return format.format(-hours, 'hour');
    return format.format(-Math.floor(hours / 24), 'day');
  },
  number: (value, locale) => new Intl.NumberFormat(locale).format(value),
  duration: ({ days, hours, minutes = 0 }, locale) => {
    let part: [number, string] = [minutes, 'minute'];
    if (days) part = [days, 'day'];
    else if (hours) part = [hours, 'hour'];
    const [value, unit] = part;
    return new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'long' }).format(
      value
    );
  },
};
