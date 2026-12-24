'use client';

import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, X } from 'lucide-react';
import { type ComponentType, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { cn } from '../lib/utils.js';
import type { BookingClock, BookingDaypart, BookingFormat } from './format.js';
import { labelParts, renderLabel } from './internal/label-parts.js';
import { BookingButton, bookingButtonClass } from './internal/ui.js';
import { visitName } from './internal/visit.js';
import { type BookingLabel, fillLabel, labelText } from './labels.js';
import { LiveStatus } from './live-status.js';
import { type SlotClassNames, slotClass } from './slots.js';
import type { BookingDayDto, BookingSlotDto, PartySlot, WizardItem } from './types.js';

/**
 * How many day chips sit under the heading.
 *
 * A thumb can scan about a week. The rest of the fetched window is picked
 * from the month, not from a wrap of every open day.
 */
const DAY_STRIP_LIMIT = 7;

/**
 * The time step — «when suits you?».
 *
 * Presentational, with one piece of state the booking machine deliberately does
 * not hold: which day the visitor is *looking at*. Nothing about it is
 * submitted and it survives no further than this screen, so putting it in the
 * machine would make the wizard remember a scroll position. What gets booked
 * still leaves here as `onPick(slot)`.
 */

// ---------------------------------------------------------------------------
// Labels
// ---------------------------------------------------------------------------

export const TIME_SCREEN_LABEL_KEYS = [
  'time.heading',
  'time.dayStrip.legend',
  'time.nearest',
  'time.current',
  'time.nextFree',
  'time.shortNotice',
  'time.weekend.pct',
  'time.weekend.mixed',
  'time.month.show',
  'time.month.hide',
  'time.month.previous',
  'time.month.next',
  'time.month.heading',
  'time.month.note',
  'time.party.sequential',
  'time.party.parallel',
  'time.party.seat',
  'time.party.seatSeparator',
  'time.parallel.offer.two',
  'time.parallel.offer.other',
  'time.parallel.accept',
  'time.empty.closed',
  'time.empty.over',
  'time.empty.full',
  'time.empty.stylist',
  'time.empty.unknown',
  'time.empty.callLink',
  'time.empty.callLinkAria',
  'time.empty.callSuffix',
  'time.empty.callPlain',
  'time.loading',
  'time.skeleton.dayPlaceholder',
  'time.taken.message',
  'time.taken.close',
] as const;

/**
 * Copy for the time step. Placeholders:
 * - `time.current` `{time}`; `time.weekend.pct` `{pct}` `{price}`; `time.weekend.mixed` `{price}`
 *   (keep a non-breaking space inside «+10 %» and the price so neither wraps)
 * - `time.month.heading` `{month}` `{year}`
 * - `time.party.sequential` `{start}` `{end}`; `time.party.parallel` `{time}` `{seats}`;
 *   `time.party.seat` `{who}` `{stylist}`
 * - `time.parallel.offer.*` `{day}` `{time}` (`two` for two people, `other` for more);
 *   `time.parallel.accept` `{time}`
 * - `time.empty.closed|over|full|unknown` `{day}`; `time.empty.stylist` `{stylist}` `{day}`.
 *   `full`, `stylist` and `unknown` are the lead of a sentence the phone line
 *   finishes (end them with the dash); `closed` and `over` are whole sentences.
 * - `time.empty.callLink|callLinkAria` `{phone}`
 */
/**
 * Opt-in keys, for the `soonest` row, `dayFullness` and the `adaptive` week
 * grid. Placeholders: `time.soonest.pick` `{day}` `{time}`;
 * `time.soonest.with` `{stylist}`; `time.dayChip.free` `{count}`;
 * `time.week.more` `{count}`.
 */
export const TIME_SCREEN_FINDER_LABEL_KEYS = [
  /** Heading of the soonest-times row, e.g. «Free soon». */
  'time.soonest.heading',
  /** Accessible name of a soonest card: `{day}` `{time}`, e.g. «{day} at {time}». */
  'time.soonest.pick',
  /** Appended to it when the card names a stylist: `{stylist}`, e.g. «with {stylist}». */
  'time.soonest.with',
  /** Screen-reader text of a day chip with openings: `{count}`, e.g. «{count} free». */
  'time.dayChip.free',
  /** The same for exactly one opening, where the language needs it (nb «1 ledig»). Falls back to `free`. */
  'time.dayChip.freeOne',
  /** A day chip with none, shown and read, e.g. «full». */
  'time.dayChip.full',
  /** A week-grid day with nothing free, e.g. «Nothing free». */
  'time.week.none',
  /** A week-grid day's button for the rest of its times: `{count}`, e.g. «{count} more». */
  'time.week.more',
] as const;

export type TimeScreenLabels = Record<(typeof TIME_SCREEN_LABEL_KEYS)[number], BookingLabel> &
  Partial<Record<(typeof TIME_SCREEN_FINDER_LABEL_KEYS)[number], BookingLabel>>;

// ---------------------------------------------------------------------------
// Slots and components
// ---------------------------------------------------------------------------

/**
 * `classNames` slots:
 * - `root` the section · `heading` the h2
 * - `dayStrip` the fieldset of day chips · `dayChip` / `dayChipSelected` one day chip
 * - `month` the month-view wrapper · `monthCell` / `monthCellSelected` a tappable date
 * - `surcharge` the weekend-note row
 * - `daypart` one daypart section · `daypartHeading` its h3
 * - `chip` a time chip · `chipNearest` a chip marked nearest · `chipCurrent` the current-hour chip
 * - `parallel` the «both at once» offer · `empty` the nothing-free card
 * - `nextFree` the «next free time» link-button · `shortNotice` the short-notice line
 */
export type TimeScreenSlot =
  | 'root'
  | 'heading'
  | 'dayStrip'
  | 'dayChip'
  | 'dayChipSelected'
  | 'month'
  | 'monthCell'
  | 'monthCellSelected'
  | 'surcharge'
  | 'daypart'
  | 'daypartHeading'
  | 'chip'
  | 'chipNearest'
  | 'chipCurrent'
  | 'parallel'
  | 'empty'
  | 'nextFree'
  | 'shortNotice'
  | 'soonest';

export interface DayChipProps {
  /** An instant inside the day. */
  dayTs: number;
  /** «Today», «Thu 3». */
  label: string;
  selected: boolean;
  /** The resolved classes (base + selected + slot overrides). */
  className: string;
  onSelect: () => void;
  /**
   * With `dayFullness`: how many starts the day has free (0 = full). Absent
   * otherwise, and the chip is the plain one-line chip.
   */
  free?: number;
  /** With `free`: what the marks say, read out (e.g. «4 free», «full»). */
  freeLabel?: string;
}

/**
 * The classes the real screen and `TimeScreenSkeleton` share, so a skeleton box
 * cannot drift from the box that replaces it.
 */
/** A two-line `dayFullness` day chip: the day, and under it how much room it has. */
const DAY_CHIP_FULLNESS_CLASS = 'h-auto min-h-11 flex-col gap-1 py-1.5';
/** The days, as a column from `md` in the adaptive layout. */
const DAY_STRIP_CLASS = 'flex flex-wrap gap-2';
const DAY_STRIP_ADAPTIVE_CLASS = 'md:flex-col md:flex-nowrap';
/** A day chip in that column: a full-width row, not a pill. */
const DAY_CHIP_ADAPTIVE_CLASS = 'md:w-full md:rounded-lg';
/** The adaptive layout's two columns (days | times) from `md`. */
const TIME_COLUMNS_CLASS =
  'space-y-6 md:grid md:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] md:items-start md:gap-8 md:space-y-0';
/** One time chip in a daypart. */
const DAYPART_CHIP_CLASS = 'min-w-20 tabular-nums';
/** One time chip in a week-grid column. */
const WEEK_CHIP_CLASS = 'h-auto min-h-11 w-full min-w-0 whitespace-normal px-1 tabular-nums';
/** A week-grid column's head: the day, and how full it is. */
const WEEK_HEAD_CLASS =
  'flex flex-col items-center gap-0.5 rounded-lg bg-muted/50 px-1 py-2 text-center';
/**
 * The room the chosen day's times keep, loading or not. The skeleton is
 * exactly this tall (its chips clipped) and the real times at least this
 * tall, so a day with fewer dayparts or times than the skeleton guessed
 * moves nothing; only a longer day grows, at the bottom of the step.
 */
const DAY_TIMES_MIN_CLASS = 'min-h-40';
const DAY_TIMES_SKELETON_CLASS = 'h-40 overflow-hidden';
/**
 * The same for the week grid's columns (heads and about six chips). From
 * `lg` the day-and-times layout keeps it too wherever the skeleton drew a
 * week, so a window that resolves to a single offered day does not collapse.
 */
const WEEK_MIN_CLASS = 'min-h-[26rem]';
const WEEK_MIN_LG_CLASS = 'lg:min-h-[26rem]';
const WEEK_SKELETON_CLASS = 'h-[26rem] overflow-hidden';
/** One «free soon» card. */
const SOONEST_CARD_CLASS =
  'flex min-h-11 w-full flex-col items-start gap-0.5 rounded-lg border border-border bg-card px-3 py-2.5 text-left';

/** How full a day looks, as filled marks out of three: 1–3 free, 4–7, 8 and more. */
export function dayFreeMarks(free: number): 0 | 1 | 2 | 3 {
  if (free <= 0) return 0;
  if (free <= 3) return 1;
  if (free <= 7) return 2;
  return 3;
}

/** One chip of the day strip: an `aria-pressed` outline button. */
export function DefaultDayChip({
  label,
  selected,
  className,
  onSelect,
  free,
  freeLabel,
}: DayChipProps) {
  if (free === undefined) {
    return (
      <BookingButton
        variant="outline"
        size="sm"
        aria-pressed={selected}
        onClick={onSelect}
        className={className}
      >
        {label}
      </BookingButton>
    );
  }
  const marks = dayFreeMarks(free);
  // Two lines and a 44 px target: the day, and under it how much room it has,
  // so a full day is seen before it is tapped rather than after.
  return (
    <BookingButton
      variant="outline"
      size="sm"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        DAY_CHIP_FULLNESS_CLASS,
        free === 0 && !selected && 'text-muted-foreground',
        className
      )}
    >
      <span>{label}</span>
      {free === 0 && freeLabel ? (
        <span className="text-[11px] font-medium leading-none">{freeLabel}</span>
      ) : (
        <>
          <span aria-hidden="true" data-testid="day-free-marks" className="flex gap-0.5">
            {[1, 2, 3].map((mark) => (
              <span
                key={mark}
                data-filled={mark <= marks ? '' : undefined}
                className={cn(
                  'block h-[3px] w-2 rounded-full bg-current',
                  mark > marks && 'opacity-25'
                )}
              />
            ))}
          </span>
          {freeLabel && <span className="sr-only">{freeLabel}</span>}
        </>
      )}
    </BookingButton>
  );
}

export interface TimeChipProps {
  startTs: number;
  /**
   * «14:30», a party's «15:00 → 16:00», a simultaneous party's
   * «15:00 (Mia with Ada · Leo with Bo)», or the current hour's
   * «15:00 · Current time». Always the chip's whole sentence.
   */
  label: string;
  /**
   * `label` as elements, in the label pack's own order, with a simultaneous
   * party's seating in a span that may wrap — so a long seating breaks onto
   * the next line instead of widening the chip past the screen.
   */
  richLabel?: ReactNode;
  /**
   * What a week-grid column shows: too narrow for the seating, so only the
   * hour, with `label` as the accessible name and the tooltip.
   */
  compactLabel?: string;
  /** One of the nearest alternatives to a slot that was just taken. */
  nearest: boolean;
  /** The screen-reader text that says so. */
  nearestLabel: string;
  /** The hour the visitor already holds: drawn, disabled, `aria-current`. */
  current: boolean;
  /** The resolved classes (base + state + slot overrides). */
  className: string;
  onPick: () => void;
}

/** One time chip. */
export function DefaultTimeChip({
  label,
  richLabel,
  compactLabel,
  nearest,
  nearestLabel,
  current,
  className,
  onPick,
}: TimeChipProps) {
  if (current) {
    return (
      <BookingButton variant="outline" size="lg" disabled aria-current="true" className={className}>
        {label}
      </BookingButton>
    );
  }
  // A compact chip draws less than its sentence, so the sentence becomes its name.
  const compact = compactLabel !== undefined;
  return (
    <BookingButton
      variant="outline"
      size="lg"
      onClick={onPick}
      aria-label={compact ? `${label}${nearest ? ` ${nearestLabel}` : ''}` : undefined}
      title={compact ? label : undefined}
      className={cn(
        !compact && richLabel !== undefined && 'h-auto max-w-full py-2 whitespace-normal',
        className
      )}
    >
      {compact && compactLabel}
      {!compact && richLabel !== undefined && (
        // One flex item, so the sentence flows and wraps as text.
        <span className="min-w-0 text-center">{richLabel}</span>
      )}
      {!compact && richLabel === undefined && label}
      {nearest && !compact && (
        // The ring says «nearest» to everyone who can see it; this says it to
        // everyone who cannot (a compact chip says it in its name).
        <span className="sr-only"> {nearestLabel}</span>
      )}
    </BookingButton>
  );
}

export interface TimeScreenComponents {
  DayChip?: ComponentType<DayChipProps>;
  TimeChip?: ComponentType<TimeChipProps>;
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

/** What the weekend note says for one day. `pct: null` = the basket carries more than one rate. */
export interface WeekendNote {
  pct: number | null;
  /** The basket's total priced on the day asked about, in minor units. */
  priceOre: number;
}

/** A family, whose slots are whole visits rather than single openings. */
export interface TimeScreenParty {
  /** The basket, for the chip label — who is being served, and the family size. */
  items: WizardItem[];
  mode: 'sequential' | 'parallel';
  /** Whole visits in the mode the visitor chose. */
  slots: PartySlot[];
  /** When a back-to-back visit starting at `slot.startTs` ends (the sequential chip's «→ 16:00»). */
  chipEndTs: (slot: PartySlot) => number;
  /**
   * The rescue for a `sequential` family whose day on screen has no
   * back-to-back opening: a simultaneous visit that day, or `null`. Asked about
   * the day actually on screen, only in `sequential` mode.
   */
  alternativeFor?: (dayTs: number) => PartySlot | null;
  /** The machine holds stylist ids; the parallel chip names people. */
  resolveStylistName: (resourceId: string) => string | null;
  onPick: (slot: PartySlot) => void;
}

export interface TimeScreenProps {
  labels: TimeScreenLabels;
  format: BookingFormat;
  /** Dayparts in display order; `format.clock.daypartOf` returns their keys. */
  dayparts: readonly BookingDaypart[];
  /** Free slots, any number of days' worth. */
  slots: BookingSlotDto[];
  /**
   * The days availability was asked for, as an instant inside each. Without it
   * the strip can only be the days that have slots — and a booked-out day has
   * none, so it could never be shown.
   */
  days?: number[];
  /**
   * The business's open dates over the same window, or `null` when they could
   * not be read (NOT the same as `[]`, which says it keeps no hours at all).
   * A date missing from the list is one it keeps no hours on. This is what
   * separates «closed», «too late today» and «full» — free slots alone cannot.
   */
  openDays?: readonly BookingDayDto[] | null;
  /**
   * The stylist the visitor asked for by name. Holds the empty-day card back
   * from claiming «full»: the hours are the business's, so an open day with no
   * slots may just be a day that stylist does not work.
   */
  stylistName?: string | null;
  /** The instant that was taken while the visitor was typing, if one was. */
  takenSlotTs?: number | null;
  /** `null` renders every phone sentence without a link. */
  phone?: string | null;
  /**
   * Offer «show the whole month» under the day strip. Every cell is coloured
   * from the same days the strip is built from; nothing outside them is tappable.
   */
  monthView?: boolean;
  /**
   * The weekend note for a day: `null` when the basket never pays a surcharge,
   * otherwise its rate and the basket total priced on `dayTs` (asked about
   * weekdays too — the row is kept, empty, so a day tap cannot move the grid).
   */
  weekendNote?: (dayTs: number) => WeekendNote | null;
  /**
   * The hour the visitor already holds, when moving an appointment. Drawn among
   * the chips, marked and not tappable; availability can never return it.
   */
  currentSlotTs?: number | null;
  onPick: (slot: BookingSlotDto) => void;
  /** A family. Present, its slots replace `slots` entirely. */
  party?: TimeScreenParty;
  /**
   * A «free soon» row above the days: the `count` (default 3) earliest starts
   * across the whole window, one tap each, so «when is the first time?» is
   * answered before any day is chosen. `resolveStylist` names who each would
   * be with (the stylist `onPick` books). Not drawn for a family or a move.
   * Needs the `time.soonest.*` labels.
   */
  soonest?: {
    count?: number;
    resolveStylist?: (resourceId: string) => { name: string; photoUrl?: string | null } | null;
  };
  /**
   * Draw each day chip with how many starts it has free (marks, or «full»),
   * as a 44 px target. Needs the `time.dayChip.*` labels.
   */
  dayFullness?: boolean;
  /** «Now», for today / tomorrow and whether today is over. Defaults to `Date.now()`. */
  now?: number;
  /**
   * The day the strip falls back to when nothing else offers one — no days,
   * no slots, no current or taken hour. Defaults to today; a caller paging
   * through later weeks passes a day inside the week on screen.
   */
  fallbackDayTs?: number | null;
  /**
   * `stack` (default): the days above the chosen day's times at every width.
   * `adaptive`: the same on a phone, with the days, the month and the weekend
   * note kept together; from `md` the days are a column beside the chosen
   * day's times; from `lg` the whole week is a grid of times, seven columns,
   * nothing to tap first. The grid needs the `time.week.*` labels and a strip
   * of at most seven days (with `monthView`, the week on screen).
   */
  layout?: 'stack' | 'adaptive';
  classNames?: SlotClassNames<TimeScreenSlot>;
  components?: TimeScreenComponents;
}

// ---------------------------------------------------------------------------
// View logic
// ---------------------------------------------------------------------------

/** How many alternatives to point at when a slot is taken: what fits under the message on a phone. */
const NEAREST_COUNT = 2;

/**
 * Where one day stands with the business — the question an empty day cannot
 * answer on its own.
 * - `unknown` — the hours could not be read.
 * - `closed` — no hours on the date, or hours posted and shut anyway (holiday).
 * - `over` — open, but the last start this visit could take has passed.
 * - `open` — open, with a start still ahead.
 */
export type DayStanding = 'unknown' | 'closed' | 'over' | 'open';

function dayStanding(
  clock: BookingClock,
  dayTs: number,
  openDays: readonly BookingDayDto[] | null | undefined,
  now: number
): DayStanding {
  if (openDays == null) return 'unknown';
  const entry = openDays.find((day) => day.dayKey === clock.dayKey(dayTs));
  if (entry === undefined || entry.lastStartTs === null) return 'closed';
  return now > entry.lastStartTs ? 'over' : 'open';
}

/**
 * The strip, in order: the days the caller offered, else the days that have
 * slots, else today — so the empty-day card always has a day to name.
 *
 * Closed days, and today once it is over, are left out (a chip is an offer);
 * a booked-out day keeps its chip, because «full» is something the visitor must
 * be able to read. A day with a bookable slot is always kept whatever the hours
 * say, and so are the day a slot was stolen from and the day of an appointment
 * being moved — the visitor is standing on them.
 */
function buildDayStrip(
  clock: BookingClock,
  slots: BookingSlotDto[],
  days: number[] | undefined,
  takenSlotTs: number | null,
  currentSlotTs: number | null,
  openDays: readonly BookingDayDto[] | null | undefined,
  now: number,
  fallbackDayTs: number | null = null
): number[] {
  const bookableKeys = new Set(slots.map((slot) => clock.dayKey(slot.startTs)));
  const byKey = new Map<string, number>();
  for (const day of days ?? slots.map((slot) => slot.startTs)) {
    const standing = dayStanding(clock, day, openDays, now);
    if (!bookableKeys.has(clock.dayKey(day)) && (standing === 'closed' || standing === 'over')) {
      continue;
    }
    byKey.set(clock.dayKey(day), day);
  }
  for (const anchor of [takenSlotTs, currentSlotTs]) {
    if (anchor !== null && !byKey.has(clock.dayKey(anchor))) {
      byKey.set(clock.dayKey(anchor), anchor);
    }
  }
  if (byKey.size === 0) {
    const fallback = fallbackDayTs ?? now;
    byKey.set(clock.dayKey(fallback), fallback);
  }
  return [...byKey.values()].sort((a, b) => a - b);
}

/** What a time chip says (`TimeChipProps`' `label`, `richLabel` and `compactLabel`). */
interface ChipText {
  label: string;
  richLabel?: ReactNode;
  compactLabel?: string;
}

/**
 * The one chip a family taps: `15:00 → 16:00`, or the parallel form
 * `15:00 (Name with Stylist · Name with Stylist)`. The parallel chip names the
 * people where the visitor has given a name and the service otherwise; its
 * seating is drawn so it can wrap, and a week column shows the hour alone.
 */
function partyChipText(
  labels: TimeScreenLabels,
  clock: BookingClock,
  slot: PartySlot,
  party: TimeScreenParty
): ChipText {
  if (slot.mode === 'sequential') {
    return {
      label: fillLabel(labels['time.party.sequential'], {
        start: clock.formatTime(slot.startTs),
        end: clock.formatTime(party.chipEndTs(slot)),
      }),
    };
  }
  const names = slot.seats.map((seat, index) => {
    const item = party.items[index];
    const who = item?.bookedForName ?? (item ? visitName(item) : '');
    const stylist = party.resolveStylistName(seat.resourceId);
    // No «with», rather than «with null»: a stylist the catalogue cannot name
    // is a reload of the resource list, not a reason to hide the slot.
    return stylist === null ? who : fillLabel(labels['time.party.seat'], { who, stylist });
  });
  const time = clock.formatTime(slot.startTs);
  const seats = names.join(labelText(labels['time.party.seatSeparator']));
  return {
    label: fillLabel(labels['time.party.parallel'], { time, seats }),
    richLabel: labelParts(labels['time.party.parallel'], {
      time,
      seats: <span className="font-normal text-muted-foreground">{seats}</span>,
    }),
    compactLabel: time,
  };
}

/**
 * The instants on offer — ONE per instant. Availability is per (start,
 * resource), so «first available» returns an 11:00 once per free stylist.
 * First-seen wins, and the stylist it carries is the one submitted. A party
 * slot is reduced to its start and first stylist for everything structural.
 */
function offeredSlots(
  slots: BookingSlotDto[],
  party: TimeScreenParty | undefined
): BookingSlotDto[] {
  if (party === undefined) {
    const byStart = new Map<number, BookingSlotDto>();
    for (const slot of slots) {
      if (!byStart.has(slot.startTs)) byStart.set(slot.startTs, slot);
    }
    return [...byStart.values()];
  }
  return party.slots.map((slot) => ({
    startTs: slot.startTs,
    resourceId: slot.seats[0]?.resourceId ?? null,
  }));
}

function weekendSentence(
  labels: TimeScreenLabels,
  format: BookingFormat,
  note: WeekendNote
): ReactNode {
  const price = format.price(note.priceOre);
  return note.pct === null
    ? renderLabel(labels['time.weekend.mixed'], { price })
    : renderLabel(labels['time.weekend.pct'], { pct: note.pct, price });
}

// Month grid — pure calendar arithmetic over the business-local date, so a
// viewer in another zone is never shown a grid built around the wrong day.

function ymd(clock: BookingClock, ts: number): { year: number; month: number; day: number } {
  const [year = 0, month = 1, day = 1] = clock.dayKey(ts).split('-').map(Number);
  return { year, month, day };
}

const MONTH_LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

function daysInMonth(year: number, month: number): number {
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  return month === 2 && leap ? 29 : (MONTH_LENGTHS[month - 1] ?? 30);
}

const SAKAMOTO = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4] as const;

/** Monday = 0 … Sunday = 6 for a calendar date. */
function weekdayIndex(year: number, month: number, day: number): number {
  const y = month < 3 ? year - 1 : year;
  const sunday0 =
    (y +
      Math.floor(y / 4) -
      Math.floor(y / 100) +
      Math.floor(y / 400) +
      SAKAMOTO[month - 1] +
      day) %
    7;
  return (sunday0 + 6) % 7;
}

/**
 * Every date of the month `ts` falls in, one instant inside each, padded with
 * `null` so the first lands under its weekday. Stepped with `dayStart`, never
 * `+ 86 400 000`, so a clock change cannot drop or double a day.
 */
function monthGrid(clock: BookingClock, ts: number): Array<number | null> {
  const { year, month, day } = ymd(clock, ts);
  const first = clock.dayStart(ts, 1 - day);
  const cells: Array<number | null> = Array.from(
    { length: weekdayIndex(year, month, 1) },
    () => null
  );
  for (let index = 0; index < daysInMonth(year, month); index += 1) {
    cells.push(clock.dayStart(first, index));
  }
  return cells;
}

// ---------------------------------------------------------------------------
// TimeScreen
// ---------------------------------------------------------------------------

export function TimeScreen({
  labels,
  format,
  dayparts,
  slots,
  days,
  openDays = null,
  stylistName = null,
  takenSlotTs = null,
  phone = null,
  weekendNote,
  currentSlotTs = null,
  monthView = false,
  onPick,
  party,
  soonest,
  dayFullness = false,
  now: nowProp,
  fallbackDayTs = null,
  layout = 'stack',
  classNames,
  components,
}: TimeScreenProps) {
  const now = nowProp ?? Date.now();
  const { clock } = format;
  const DayChip = components?.DayChip ?? DefaultDayChip;

  const bookable = offeredSlots(slots, party);
  // The current-hour marker rides along with the real openings so the strip,
  // the daypart grouping and the chip order all place it without a second code
  // path. Every decision about whether there is anything to BOOK reads
  // `bookable` instead.
  const offered =
    currentSlotTs !== null && !bookable.some((slot) => slot.startTs === currentSlotTs)
      ? [...bookable, { startTs: currentSlotTs, resourceId: null }]
      : bookable;

  // Free starts per day, for the fullness marks (the current-hour marker is not free).
  const freeByDay = new Map<string, number>();
  if (dayFullness) {
    for (const slot of bookable) {
      if (slot.startTs === currentSlotTs) continue;
      const key = clock.dayKey(slot.startTs);
      freeByDay.set(key, (freeByDay.get(key) ?? 0) + 1);
    }
  }
  // Whether the row is drawn is known before the openings (the skeleton
  // draws it on the same terms); only what is in it waits for them.
  const soonestRow = soonest !== undefined && !party && currentSlotTs === null;
  const soonestSlots = soonestRow
    ? [...bookable]
        .filter((slot) => slot.startTs >= now)
        .sort((a, b) => a.startTs - b.startTs)
        .slice(0, soonest.count ?? 3)
    : [];
  const partyByStart = new Map(party?.slots.map((slot) => [slot.startTs, slot]) ?? []);

  const offeredDays = buildDayStrip(
    clock,
    offered,
    days,
    takenSlotTs,
    currentSlotTs,
    openDays,
    now,
    fallbackDayTs
  );

  // Read back through the offered days rather than held as a day of its own,
  // so new availability cannot leave the step pointing at a day no longer
  // offered — including one chosen from the month, past the first week.
  const [tappedDayKey, setTappedDayKey] = useState<string | null>(null);
  const [showMonth, setShowMonth] = useState(false);
  const [monthTs, setMonthTs] = useState<number | null>(null);
  const selectedDay =
    offeredDays.find((day) => clock.dayKey(day) === tappedDayKey) ??
    // A stolen slot lands the visitor back on the day they just lost.
    (takenSlotTs === null
      ? undefined
      : offeredDays.find((day) => clock.dayKey(day) === clock.dayKey(takenSlotTs))) ??
    // Moving an appointment opens on the day it is on.
    (currentSlotTs === null
      ? undefined
      : offeredDays.find((day) => clock.dayKey(day) === clock.dayKey(currentSlotTs))) ??
    offeredDays[0] ??
    now;

  // Without a month, every offered day stays a chip — there is nowhere else
  // to reach it. With a month, the chips are the week that contains the day
  // on screen, never the whole window.
  const selectedIndex = offeredDays.findIndex(
    (day) => clock.dayKey(day) === clock.dayKey(selectedDay)
  );
  // Fixed weeks of seven, counted from the first offered day. Starting the
  // slice at the selected day would drop the previous chip on every tap.
  const stripStart =
    !monthView || selectedIndex < 0
      ? 0
      : Math.floor(selectedIndex / DAY_STRIP_LIMIT) * DAY_STRIP_LIMIT;
  const strip = monthView
    ? offeredDays.slice(stripStart, stripStart + DAY_STRIP_LIMIT)
    : offeredDays;

  const selectedKey = clock.dayKey(selectedDay);
  const daySlots = offered
    .filter((slot) => clock.dayKey(slot.startTs) === selectedKey)
    .sort((a, b) => a.startTs - b.startTs);
  const dayBookable = daySlots.filter((slot) => slot.startTs !== currentSlotTs);

  const nearest = new Set(
    takenSlotTs === null
      ? []
      : [...dayBookable]
          .sort((a, b) => Math.abs(a.startTs - takenSlotTs) - Math.abs(b.startTs - takenSlotTs))
          .slice(0, NEAREST_COUNT)
          .map((slot) => slot.startTs)
  );

  // Over the openings, never the marker.
  const earliest = bookable.reduce<BookingSlotDto | null>(
    (best, slot) => (best === null || slot.startTs < best.startTs ? slot : best),
    null
  );
  const elsewhere =
    earliest !== null && clock.dayKey(earliest.startTs) !== selectedKey ? earliest : null;

  const isToday = clock.daysBetween(now, selectedDay) === 0;

  // Whether the basket pays a surcharge on ANY day decides whether the row
  // exists; the day on screen only decides what is in it.
  const surcharge = weekendNote?.(selectedDay) ?? null;
  const alternative =
    party !== undefined && party.mode === 'sequential'
      ? (party.alternativeFor?.(selectedDay) ?? null)
      : null;

  const adaptive = layout === 'adaptive';
  // The week grid shows the strip whole, so it needs one week of it, and its words.
  const weekNone = labels['time.week.none'];
  const weekMore = labels['time.week.more'];
  const week =
    adaptive &&
    strip.length > 1 &&
    strip.length <= DAY_STRIP_LIMIT &&
    weekNone !== undefined &&
    weekMore !== undefined
      ? { none: weekNone, more: weekMore }
      : null;
  // Whether `TimeScreenSkeleton` drew a week grid: from the days asked for,
  // before closed and elapsed ones are dropped.
  const weekHeld =
    adaptive &&
    weekNone !== undefined &&
    weekMore !== undefined &&
    (days === undefined || (days.length > 1 && (monthView || days.length <= DAY_STRIP_LIMIT)));
  const TimeChip = components?.TimeChip ?? DefaultTimeChip;

  const dayStrip = strip.length > 1 && (
    <fieldset
      className={slotClass(
        classNames,
        'dayStrip',
        cn(DAY_STRIP_CLASS, adaptive && DAY_STRIP_ADAPTIVE_CLASS)
      )}
    >
      <legend className="sr-only">{labels['time.dayStrip.legend']}</legend>
      {strip.map((day) => {
        const selected = clock.dayKey(day) === selectedKey;
        return (
          <DayChip
            key={clock.dayKey(day)}
            dayTs={day}
            label={clock.dayChip(day, now)}
            selected={selected}
            onSelect={() => setTappedDayKey(clock.dayKey(day))}
            {...(dayFullness
              ? dayFreeProps(
                  labels,
                  freeByDay.get(clock.dayKey(day)) ?? 0,
                  // «Full» only when it is true of the business: an open
                  // day, asked for everyone — not hours that could not be
                  // read, nor a day one named stylist does not work, nor a
                  // family's day (the other mode may still seat them).
                  !party &&
                    stylistName === null &&
                    dayStanding(clock, day, openDays, now) === 'open'
                )
              : {})}
            className={cn(
              'rounded-full',
              // A column of days: full-width rows, not pills.
              adaptive && DAY_CHIP_ADAPTIVE_CLASS,
              selected ? 'border-primary bg-primary/10 font-bold ring-2 ring-primary' : '',
              classNames?.dayChip,
              selected ? classNames?.dayChipSelected : undefined
            )}
          />
        );
      })}
    </fieldset>
  );

  const month = monthView && (
    <MonthCalendar
      labels={labels}
      clock={clock}
      open={showMonth}
      onToggle={() => setShowMonth((shown) => !shown)}
      monthTs={monthTs ?? selectedDay}
      onMonth={setMonthTs}
      strip={offeredDays}
      selectedDay={selectedDay}
      now={now}
      onPickDay={(day) => setTappedDayKey(clock.dayKey(day))}
      classNames={classNames}
    />
  );

  const surchargeRow = surcharge !== null && (
    // The label's own pieces rather than JSX whitespace: the non-breaking
    // spaces in the label are load-bearing, and JSX whitespace between
    // children is not the place to rely on which kind of space survived.
    <p
      data-testid="surcharge-row"
      className={slotClass(classNames, 'surcharge', 'min-h-5 text-sm text-muted-foreground')}
    >
      {clock.isWeekend(selectedDay) ? weekendSentence(labels, format, surcharge) : null}
    </p>
  );

  const dayTimes = (
    <>
      {/* A family whose chosen day has no back-to-back opening is offered the
          simultaneous one rather than the telephone — never beside slots that
          already exist, because it is only asked when the day is empty. */}
      {dayBookable.length === 0 && alternative && party && (
        <ParallelInstead
          labels={labels}
          clock={clock}
          slot={alternative}
          day={selectedDay}
          now={now}
          size={party.items.length}
          onAccept={() => party.onPick(alternative)}
          className={classNames?.parallel}
        />
      )}
      {dayBookable.length === 0 && !(alternative && party) && (
        <NothingFreeCard
          labels={labels}
          format={format}
          day={selectedDay}
          now={now}
          phone={phone}
          standing={dayStanding(clock, selectedDay, openDays, now)}
          stylistName={stylistName}
          className={classNames?.empty}
        />
      )}
      {dayBookable.length > 0 && (
        <DaypartSections
          labels={labels}
          clock={clock}
          dayparts={dayparts}
          daySlots={daySlots}
          nearest={nearest}
          currentSlotTs={currentSlotTs}
          party={party}
          partyByStart={partyByStart}
          onPick={onPick}
          classNames={classNames}
          TimeChip={TimeChip}
        />
      )}

      {elsewhere && (
        <BookingButton
          variant="link"
          onClick={() => setTappedDayKey(clock.dayKey(elsewhere.startTs))}
          className={classNames?.nextFree}
        >
          {labels['time.nextFree']}
        </BookingButton>
      )}

      {isToday && dayBookable.length > 0 && (
        <ShortNoticeLine
          labels={labels}
          format={format}
          phone={phone}
          className={classNames?.shortNotice}
        />
      )}
    </>
  );

  return (
    <section
      aria-labelledby="booking-time-heading"
      className={slotClass(classNames, 'root', 'space-y-6')}
    >
      <TimeHeading labels={labels} className={classNames?.heading} />

      {soonestRow && (
        <SoonestRow
          labels={labels}
          format={format}
          slots={soonestSlots}
          count={soonest.count ?? 3}
          now={now}
          resolveStylist={soonest?.resolveStylist}
          weekendNote={weekendNote}
          onPick={onPick}
          className={classNames?.soonest}
        />
      )}

      {adaptive ? (
        <>
          {/* Above both arrangements: the week grid turns pages with it too. */}
          {month}
          <div
            data-testid="time-columns"
            className={cn(TIME_COLUMNS_CLASS, weekHeld && WEEK_MIN_LG_CLASS, week && 'lg:hidden')}
          >
            {/* One group: the days and what they cost sit together, without a
                band of empty space between them and the first time. */}
            <div className="space-y-2">
              {dayStrip}
              {surchargeRow}
            </div>
            <div className={cn('min-w-0 space-y-6', DAY_TIMES_MIN_CLASS)}>{dayTimes}</div>
          </div>
          {week && (
            <WeekGrid
              labels={labels}
              words={week}
              format={format}
              days={strip}
              offered={offered}
              currentSlotTs={currentSlotTs}
              nearest={nearest}
              party={party}
              partyByStart={partyByStart}
              onPick={onPick}
              freeByDay={dayFullness ? freeByDay : null}
              openDays={openDays}
              stylistName={stylistName}
              weekendNote={weekendNote}
              phone={phone}
              now={now}
              classNames={classNames}
              TimeChip={TimeChip}
              empty={
                <NothingFreeCard
                  labels={labels}
                  format={format}
                  day={selectedDay}
                  now={now}
                  phone={phone}
                  standing={dayStanding(clock, selectedDay, openDays, now)}
                  stylistName={stylistName}
                  className={classNames?.empty}
                />
              }
              next={
                elsewhere &&
                !strip.some((day) => clock.dayKey(day) === clock.dayKey(elsewhere.startTs)) && (
                  <BookingButton
                    variant="link"
                    onClick={() => setTappedDayKey(clock.dayKey(elsewhere.startTs))}
                    className={classNames?.nextFree}
                  >
                    {labels['time.nextFree']}
                  </BookingButton>
                )
              }
              className="hidden lg:block"
            />
          )}
        </>
      ) : (
        <>
          {dayStrip}
          {month}
          {surchargeRow}
          <div className={cn('space-y-6', DAY_TIMES_MIN_CLASS)}>{dayTimes}</div>
        </>
      )}
    </section>
  );
}

/** How many times a week-grid day shows before «{count} more». */
const WEEK_CAP = 8;

/**
 * `layout="adaptive"` from `lg`: the week as seven columns of times, so a
 * wide screen books in one tap. Each day heads its column with how full it is;
 * a long day folds after `WEEK_CAP`; an empty one says so, or offers a
 * family's simultaneous time. The chips are the strip's own `TimeChip`s.
 */
function WeekGrid({
  labels,
  words,
  format,
  days,
  offered,
  currentSlotTs,
  nearest,
  party,
  partyByStart,
  onPick,
  freeByDay,
  openDays,
  stylistName,
  weekendNote,
  phone,
  now,
  classNames,
  TimeChip,
  empty,
  next,
  className,
}: {
  labels: TimeScreenLabels;
  /** The grid's own words, there because `layout="adaptive"` checked for them. */
  words: { none: BookingLabel; more: BookingLabel };
  format: BookingFormat;
  days: number[];
  offered: BookingSlotDto[];
  currentSlotTs: number | null;
  nearest: Set<number>;
  party: TimeScreenParty | undefined;
  partyByStart: Map<number, PartySlot>;
  onPick: (slot: BookingSlotDto) => void;
  /** Free starts per day, with `dayFullness`. */
  freeByDay: Map<string, number> | null;
  openDays: readonly BookingDayDto[] | null;
  stylistName: string | null;
  weekendNote?: (dayTs: number) => WeekendNote | null;
  phone: string | null;
  now: number;
  classNames: SlotClassNames<TimeScreenSlot> | undefined;
  TimeChip: ComponentType<TimeChipProps>;
  /** The day view's nothing-free card, shown when no day of the week has a time. */
  empty: ReactNode;
  /** The «next free time» link, when the first opening is past this week. */
  next: ReactNode;
  className?: string;
}) {
  const { clock } = format;
  const id = useId();
  const [unfolded, setUnfolded] = useState<string | null>(null);
  // Unfolding unmounts the button that held focus: hand it to the first time
  // it revealed, so a keyboard user carries on where they were.
  const lists = useRef(new Map<string, HTMLUListElement | null>());
  useEffect(() => {
    if (unfolded === null) return;
    lists.current.get(unfolded)?.querySelectorAll('button')[WEEK_CAP]?.focus();
  }, [unfolded]);

  const week = days.map((day) => {
    const key = clock.dayKey(day);
    const daySlots = offered
      .filter((slot) => clock.dayKey(slot.startTs) === key)
      .sort((a, b) => a.startTs - b.startTs);
    const bookable = daySlots.filter((slot) => slot.startTs !== currentSlotTs).length;
    const alternative =
      bookable === 0 && party?.mode === 'sequential' ? (party.alternativeFor?.(day) ?? null) : null;
    return { day, key, daySlots, bookable, alternative };
  });
  const todayOpen = week.some(
    ({ day, bookable }) => bookable > 0 && clock.daysBetween(now, day) === 0
  );
  const anyBookable = week.some(({ bookable, alternative }) => bookable > 0 || alternative);

  const columns = week.map(({ day, key, daySlots, bookable, alternative }, column) => {
    // Each weekend day says its own surcharge: the price is the basket priced
    // on that date, and Saturday's need not be Sunday's.
    const note = clock.isWeekend(day) ? (weekendNote?.(day) ?? null) : null;
    const shown = unfolded === key ? daySlots : daySlots.slice(0, WEEK_CAP);
    const more = daySlots.length - shown.length;
    const headId = `${id}-day-${column}`;
    const free =
      freeByDay === null
        ? null
        : dayFreeProps(
            labels,
            freeByDay.get(key) ?? 0,
            !party && stylistName === null && dayStanding(clock, day, openDays, now) === 'open'
          ).freeLabel;
    return (
      <li key={key} className="min-w-0 space-y-2">
        <p id={headId} className={WEEK_HEAD_CLASS}>
          <span className="max-w-full truncate text-sm font-semibold">
            {clock.dayChip(day, now)}
          </span>
          {free ? (
            <span className="max-w-full truncate text-xs text-muted-foreground">{free}</span>
          ) : null}
        </p>
        {note !== null && (
          <p
            data-testid="week-surcharge"
            className={slotClass(
              classNames,
              'surcharge',
              'px-1 text-center text-xs leading-tight text-muted-foreground'
            )}
          >
            {weekendSentence(labels, format, note)}
          </p>
        )}
        {shown.length > 0 && (
          <ul
            ref={(node) => {
              lists.current.set(key, node);
            }}
            aria-labelledby={headId}
            className="flex flex-col gap-1.5"
          >
            {shown.map((slot) => {
              const partySlot = partyByStart.get(slot.startTs);
              const current = slot.startTs === currentSlotTs;
              const isNearest = !current && nearest.has(slot.startTs);
              return (
                <li key={slot.startTs}>
                  <TimeChip
                    startTs={slot.startTs}
                    {...chipText(labels, clock, slot, current, partySlot, party)}
                    nearest={isNearest}
                    nearestLabel={labelText(labels['time.nearest'])}
                    current={current}
                    onPick={() => (partySlot && party ? party.onPick(partySlot) : onPick(slot))}
                    className={cn(
                      WEEK_CHIP_CLASS,
                      isNearest ? 'border-primary ring-2 ring-primary' : '',
                      classNames?.chip,
                      isNearest ? classNames?.chipNearest : undefined,
                      current ? classNames?.chipCurrent : undefined
                    )}
                  />
                </li>
              );
            })}
          </ul>
        )}
        {more > 0 && (
          <BookingButton
            variant="link"
            size="sm"
            onClick={() => setUnfolded(key)}
            className="w-full"
          >
            {renderLabel(words.more, { count: more })}
          </BookingButton>
        )}
        {bookable === 0 &&
          (alternative && party ? (
            <BookingButton
              size="sm"
              onClick={() => party.onPick(alternative)}
              className="h-auto min-h-11 w-full whitespace-normal tabular-nums"
            >
              {renderLabel(labels['time.parallel.accept'], {
                time: clock.formatTime(alternative.startTs),
              })}
            </BookingButton>
          ) : (
            <p className="px-1 text-center text-xs text-muted-foreground">
              {renderLabel(words.none)}
            </p>
          ))}
      </li>
    );
  });

  return (
    <div data-testid="time-week" className={cn('space-y-4', className)}>
      <ol className={cn('grid grid-cols-7 gap-2', WEEK_MIN_CLASS)}>{columns}</ol>
      {/* A week with nothing to tap still says why and what to do: the same
          card and «next free» link the day view gives an empty day. */}
      {!anyBookable && empty}
      {next}
      {todayOpen && (
        <ShortNoticeLine
          labels={labels}
          format={format}
          phone={phone}
          className={classNames?.shortNotice}
        />
      )}
    </div>
  );
}

/** A time chip's words: the hour, the held hour marked, or a family's whole visit. */
function chipText(
  labels: TimeScreenLabels,
  clock: BookingClock,
  slot: BookingSlotDto,
  current: boolean,
  partySlot: PartySlot | undefined,
  party: TimeScreenParty | undefined
): ChipText {
  const time = clock.formatTime(slot.startTs);
  if (current) return { label: fillLabel(labels['time.current'], { time }) };
  if (partySlot && party) return partyChipText(labels, clock, partySlot, party);
  return { label: time };
}

/** The weekend note as one plain sentence, for a card that books without the notice on screen. */
function weekendSentenceText(
  labels: TimeScreenLabels,
  format: BookingFormat,
  note: WeekendNote
): string {
  const price = format.price(note.priceOre);
  return note.pct === null
    ? fillLabel(labels['time.weekend.mixed'], { price })
    : fillLabel(labels['time.weekend.pct'], { pct: note.pct, price });
}

/** A day chip's `free` and `freeLabel`. */
function dayFreeProps(
  labels: TimeScreenLabels,
  free: number,
  canClaimFull: boolean
): { free: number; freeLabel: string } {
  let label: BookingLabel | undefined;
  if (free === 0) label = canClaimFull ? labels['time.dayChip.full'] : undefined;
  else if (free === 1) label = labels['time.dayChip.freeOne'] ?? labels['time.dayChip.free'];
  else label = labels['time.dayChip.free'];
  return { free, freeLabel: label ? fillLabel(label, { count: free }) : '' };
}

type ResolveStylist = (resourceId: string) => { name: string; photoUrl?: string | null } | null;

/**
 * «Free soon»: the earliest starts across the window as cards (the day, the
 * time, and who it would be with), each booking exactly what `onPick` books
 * for that start.
 */
function SoonestRow({
  labels,
  format,
  slots,
  count,
  now,
  resolveStylist,
  weekendNote,
  onPick,
  className,
}: {
  labels: TimeScreenLabels;
  format: BookingFormat;
  slots: BookingSlotDto[];
  /** The cards the skeleton held: a shorter row keeps their room, and no row keeps it blank. */
  count: number;
  now: number;
  resolveStylist?: ResolveStylist;
  weekendNote?: (dayTs: number) => WeekendNote | null;
  onPick: (slot: BookingSlotDto) => void;
  className?: string;
}) {
  const { clock } = format;
  const heading = labels['time.soonest.heading'];
  const empty = slots.length === 0;
  const pick = labels['time.soonest.pick'];
  const withWho = labels['time.soonest.with'];
  return (
    <section
      aria-label={heading && !empty ? fillLabel(heading, {}) : undefined}
      aria-hidden={empty || undefined}
      className={cn('space-y-2', empty && 'invisible', className)}
    >
      {heading && (
        <p aria-hidden="true" className="text-sm font-semibold text-muted-foreground">
          {renderLabel(heading)}
        </p>
      )}
      <ul className="grid grid-cols-3 gap-2">
        {slots.map((slot) => {
          const stylist =
            slot.resourceId !== null && resolveStylist ? resolveStylist(slot.resourceId) : null;
          const day = clock.dayChip(slot.startTs, now);
          const time = clock.formatTime(slot.startTs);
          const name = stylist ? format.stylistName(stylist.name) : null;
          // A weekend card says its surcharge itself: the notice under the
          // days only speaks for the day on screen, and a card books without it.
          const note = clock.isWeekend(slot.startTs) ? (weekendNote?.(slot.startTs) ?? null) : null;
          const surcharge = note ? weekendSentenceText(labels, format, note) : null;
          const ariaLabel = [
            pick ? fillLabel(pick, { day, time }) : `${day} ${time}`,
            name && withWho ? fillLabel(withWho, { stylist: name }) : null,
            surcharge,
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <li key={slot.startTs} className="min-w-0">
              <button
                type="button"
                aria-label={ariaLabel}
                onClick={() => onPick(slot)}
                className={cn(
                  SOONEST_CARD_CLASS,
                  'transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
                )}
              >
                <span className="max-w-full truncate text-xs font-medium text-muted-foreground">
                  {day}
                </span>
                <span className="font-sans text-xl font-bold leading-tight text-primary tabular-nums">
                  {time}
                </span>
                {/* With stylists resolved, every card keeps the stylist's
                    line (a photo's 20 px), named or not, as the skeleton
                    holds it: a row of «any stylist» openings is no shorter. */}
                {resolveStylist && !name && (
                  <span aria-hidden="true" data-testid="soonest-stylist-room" className="min-h-5" />
                )}
                {name && (
                  <span className="flex min-h-5 min-w-0 max-w-full items-center gap-1.5 text-xs">
                    {stylist?.photoUrl && (
                      <img
                        src={stylist.photoUrl}
                        alt=""
                        width={20}
                        height={20}
                        decoding="async"
                        className="size-5 shrink-0 rounded-full object-cover"
                      />
                    )}
                    <span className="truncate">{name}</span>
                  </span>
                )}
                {surcharge && (
                  <span
                    data-testid="soonest-surcharge"
                    className="max-w-full text-[11px] leading-tight text-muted-foreground"
                  >
                    {surcharge}
                  </span>
                )}
              </button>
            </li>
          );
        })}
        {Array.from({ length: Math.max(0, count - slots.length) }, (_, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length placeholders
          <li key={index} aria-hidden="true" className="invisible min-w-0">
            <SoonestCardPlaceholder stylist={resolveStylist !== undefined} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * A «free soon» card's boxes without its words: the skeleton's card, and the
 * room a card the openings did not fill keeps in the real row.
 */
function SoonestCardPlaceholder({
  stylist,
  dayText = '',
  className,
}: {
  /** Hold the stylist's line, as a card does when the row resolves stylists. */
  stylist: boolean;
  dayText?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn(SOONEST_CARD_CLASS, className)}>
      <span className="text-xs font-medium">{dayText || '\u00a0'}</span>
      <span className="font-sans text-xl font-bold leading-tight tabular-nums">00:00</span>
      {stylist && (
        <span className="flex items-center gap-1.5 text-xs">
          <span className="size-5 shrink-0 rounded-full bg-muted" />
          <span className="h-3 w-12 rounded bg-muted" />
        </span>
      )}
    </div>
  );
}

function TimeHeading({
  labels,
  className,
}: {
  labels: Pick<TimeScreenLabels, 'time.heading'>;
  className?: string;
}) {
  return (
    <h2
      id="booking-time-heading"
      tabIndex={-1}
      className={cn('font-sans text-2xl font-bold outline-none md:text-3xl', className)}
    >
      {labels['time.heading']}
    </h2>
  );
}

// ---------------------------------------------------------------------------
// TakenToast
// ---------------------------------------------------------------------------

/** How long the «just taken» toast stays up before it gets out of the way. */
const TOAST_MS = 8000;

export interface TakenToastProps {
  labels: Pick<TimeScreenLabels, 'time.taken.message' | 'time.taken.close'>;
  /** The instant that was just lost; each new one is a fresh toast. */
  takenSlotTs: number | null;
  className?: string;
}

/**
 * «That one was just taken», as a toast over the page. Fixed, so it moves
 * nothing; the ringed chips carry the message once it has gone. Render it ONCE,
 * outside any skeleton-or-step switch, so a re-read of the openings cannot
 * remount it. The live region is mounted empty and filled after mount.
 */
export function TakenToast({ labels, takenSlotTs, className }: TakenToastProps) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (takenSlotTs === null) {
      setShown(false);
      return;
    }
    setShown(true);
    const timer = window.setTimeout(() => setShown(false), TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [takenSlotTs]);
  return (
    <div
      role="status"
      aria-live="polite"
      className={
        shown
          ? cn(
              'fixed inset-x-4 bottom-24 z-50 mx-auto flex max-w-md items-center gap-3 rounded-lg border border-secondary/40 bg-background px-5 py-3 text-sm shadow-lg',
              className
            )
          : 'sr-only'
      }
    >
      {shown && (
        <>
          <p className="flex-1">{labels['time.taken.message']}</p>
          <button
            type="button"
            aria-label={labelText(labels['time.taken.close'])}
            onClick={() => setShown(false)}
            className="flex size-8 shrink-0 items-center justify-center rounded-full hover:bg-muted"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// TimeScreenSkeleton
// ---------------------------------------------------------------------------

export interface TimeScreenSkeletonProps {
  labels: Pick<TimeScreenLabels, 'time.heading' | 'time.loading' | 'time.skeleton.dayPlaceholder'> &
    Partial<
      Pick<
        TimeScreenLabels,
        'time.soonest.heading' | 'time.month.show' | 'time.week.none' | 'time.week.more'
      >
    >;
  /** How many day chips to hold. */
  days?: number;
  /** Hold the «show the whole month» row too, when the real step will draw it. */
  monthView?: boolean;
  /** Hold the weekend-surcharge row, when the basket pays one — the real step keeps it on every day. */
  surchargeRow?: boolean;
  /**
   * The step's own `soonest`, passed as is: holds the «free soon» row of
   * `count` cards (with the stylist's line when it has `resolveStylist`).
   * Leave it out where the step draws no row (a family, a move).
   */
  soonest?: TimeScreenProps['soonest'];
  /** The step's own `dayFullness`: two-line day chips (and a fullness line on each week day). */
  dayFullness?: boolean;
  /**
   * The step's own `layout`. `adaptive` holds the days as a column beside the
   * times from `md` and, with the `time.week.*` labels and at most seven
   * days, the seven-column week grid from `lg` — the same boxes the step draws.
   */
  layout?: TimeScreenProps['layout'];
  /** How many daypart groups (heading + chips) to hold; the step draws one per daypart with times. */
  dayparts?: number;
  className?: string;
}

/** Time chips held per daypart: one row on a phone for several dayparts, two for one. */
const SKELETON_CHIPS_ONE_DAYPART = 8;
const SKELETON_CHIPS_PER_DAYPART = 4;

/**
 * The time step before its openings are in: the same heading, «free soon» row,
 * day strip, month row, weekend row and daypart groups — and, for
 * `layout="adaptive"`, the same two columns at `md` and week grid at `lg` —
 * each box built from the real one's classes, so nothing moves when the
 * openings land. Pass it the props the step will get.
 */
export function TimeScreenSkeleton({
  labels,
  days = 7,
  monthView = false,
  surchargeRow = false,
  soonest,
  dayFullness = false,
  layout = 'stack',
  dayparts = 1,
  className,
}: TimeScreenSkeletonProps) {
  const adaptive = layout === 'adaptive';
  const stripDays = monthView ? Math.min(days, DAY_STRIP_LIMIT) : days;
  const week =
    adaptive &&
    stripDays > 1 &&
    stripDays <= DAY_STRIP_LIMIT &&
    labels['time.week.none'] !== undefined &&
    labels['time.week.more'] !== undefined;
  const placeholder = labels['time.skeleton.dayPlaceholder'];
  const pulse = 'animate-pulse border-border bg-muted text-transparent';
  const dayChip = bookingButtonClass({
    variant: 'outline',
    size: 'sm',
    className: cn(
      'rounded-full',
      dayFullness && DAY_CHIP_FULLNESS_CLASS,
      adaptive && DAY_CHIP_ADAPTIVE_CLASS,
      pulse
    ),
  });
  const slotChip = bookingButtonClass({
    variant: 'outline',
    size: 'lg',
    className: cn(DAYPART_CHIP_CLASS, pulse),
  });
  const weekChip = bookingButtonClass({
    variant: 'outline',
    size: 'lg',
    className: cn(WEEK_CHIP_CLASS, pulse),
  });
  const groups = Math.max(1, dayparts);
  const chipsPerGroup = groups === 1 ? SKELETON_CHIPS_ONE_DAYPART : SKELETON_CHIPS_PER_DAYPART;

  const soonestRow = soonest && (
    <div data-testid="soonest-skeleton" className="space-y-2">
      {labels['time.soonest.heading'] && (
        <p className="text-sm font-semibold text-muted-foreground">
          {renderLabel(labels['time.soonest.heading'])}
        </p>
      )}
      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: soonest.count ?? 3 }, (_, index) => (
          <SoonestCardPlaceholder
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length placeholders
            key={index}
            stylist={soonest.resolveStylist !== undefined}
            dayText={placeholder}
            className="animate-pulse text-transparent"
          />
        ))}
      </div>
    </div>
  );

  const dayStrip = stripDays > 1 && (
    <div className={cn(DAY_STRIP_CLASS, adaptive && DAY_STRIP_ADAPTIVE_CLASS)}>
      {Array.from({ length: stripDays }, (_, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length placeholders
        <span key={index} data-testid="day-chip-skeleton" className={dayChip}>
          <span>{placeholder}</span>
          {dayFullness && (
            <span className="flex gap-0.5">
              {[1, 2, 3].map((mark) => (
                <span key={mark} className="block h-[3px] w-2 rounded-full" />
              ))}
            </span>
          )}
        </span>
      ))}
    </div>
  );

  const month = monthView && (
    <div className="space-y-3">
      {labels['time.month.show'] ? (
        <span
          data-testid="month-toggle-skeleton"
          className={bookingButtonClass({
            variant: 'link',
            size: 'sm',
            className: 'animate-pulse rounded bg-muted px-0 text-transparent',
          })}
        >
          {labels['time.month.show']}
          <span className="size-4" />
        </span>
      ) : (
        <span className="block h-8 w-36 animate-pulse rounded bg-muted" />
      )}
    </div>
  );

  const surcharge = surchargeRow && (
    <span data-testid="surcharge-row-skeleton" className="block min-h-5" />
  );

  const times = Array.from({ length: groups }, (_, group) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length placeholders
    <div key={group} data-testid="daypart-skeleton" className="space-y-3">
      {/* An h3 of `text-lg` is one 28 px line. */}
      <span className="block h-7 w-32 animate-pulse rounded bg-muted" />
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: chipsPerGroup }, (_, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length placeholders
          <span key={index} data-testid="slot-skeleton" className={slotChip}>
            00:00
          </span>
        ))}
      </div>
    </div>
  ));

  return (
    <section aria-labelledby="booking-time-heading" className={cn('space-y-6', className)}>
      <TimeHeading labels={labels} />
      <LiveStatus text={labelText(labels['time.loading'])} />
      {soonestRow && <div aria-hidden="true">{soonestRow}</div>}
      {adaptive ? (
        <div aria-hidden="true" className="space-y-6">
          {month}
          <div
            data-testid="time-columns-skeleton"
            className={cn(TIME_COLUMNS_CLASS, week && WEEK_MIN_LG_CLASS, week && 'lg:hidden')}
          >
            <div className="space-y-2">
              {dayStrip}
              {surcharge}
            </div>
            <div className={cn('min-w-0 space-y-6', DAY_TIMES_SKELETON_CLASS)}>{times}</div>
          </div>
          {week && (
            <div data-testid="time-week-skeleton" className="hidden space-y-4 lg:block">
              <div className={cn('grid grid-cols-7 gap-2', WEEK_SKELETON_CLASS)}>
                {Array.from({ length: stripDays }, (_, column) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length placeholders
                  <div key={column} className="min-w-0 space-y-2">
                    <p className={cn(WEEK_HEAD_CLASS, 'animate-pulse text-transparent')}>
                      <span className="max-w-full truncate text-sm font-semibold">
                        {placeholder}
                      </span>
                      {dayFullness && <span className="text-xs">&nbsp;</span>}
                    </p>
                    <div className="flex flex-col gap-1.5">
                      {Array.from({ length: WEEK_CAP }, (_, index) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length placeholders
                        <span key={index} data-testid="week-slot-skeleton" className={weekChip}>
                          00:00
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div aria-hidden="true" className="space-y-6">
          {dayStrip}
          {month}
          {surcharge}
          <div className={cn('space-y-6', DAY_TIMES_SKELETON_CLASS)}>{times}</div>
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Month view
// ---------------------------------------------------------------------------

/**
 * «Show the whole month» — the fetched window laid out as the month it sits in.
 * Only days the caller asked about are tappable; every other cell is inert,
 * because a calendar that let a visitor tap an unasked-about date and then
 * said «full» would be inventing a fact. Collapsed by default; navigable both
 * ways, never disabled.
 */
function MonthCalendar({
  labels,
  clock,
  open,
  onToggle,
  monthTs,
  onMonth,
  strip,
  selectedDay,
  now,
  onPickDay,
  classNames,
}: {
  labels: TimeScreenLabels;
  clock: BookingClock;
  open: boolean;
  onToggle: () => void;
  monthTs: number;
  onMonth: (ts: number) => void;
  strip: number[];
  selectedDay: number;
  now: number;
  onPickDay: (day: number) => void;
  classNames: SlotClassNames<TimeScreenSlot> | undefined;
}) {
  const offered = new Map(strip.map((day) => [clock.dayKey(day), day]));
  const cells = open ? monthGrid(clock, monthTs) : [];
  const { year, month, day: anchorDay } = ymd(clock, monthTs);
  const firstOfMonth = clock.dayStart(monthTs, 1 - anchorDay);
  const monthName = clock.monthName(month);
  const heading = renderLabel(labels['time.month.heading'], {
    month: `${monthName.charAt(0).toUpperCase()}${monthName.slice(1)}`,
    year,
  });
  const selectedKey = clock.dayKey(selectedDay);

  return (
    <div className={slotClass(classNames, 'month', 'space-y-3')}>
      <BookingButton
        variant="link"
        size="sm"
        aria-expanded={open}
        onClick={onToggle}
        className="px-0"
      >
        {open ? labels['time.month.hide'] : labels['time.month.show']}
        {open ? (
          <ChevronUp aria-hidden="true" className="size-4" />
        ) : (
          <ChevronDown aria-hidden="true" className="size-4" />
        )}
      </BookingButton>

      {open && (
        <div className="space-y-3 rounded-lg border border-border bg-card px-4 py-4">
          <div className="flex items-center justify-between gap-3">
            <BookingButton
              variant="outline"
              size="icon"
              aria-label={labelText(labels['time.month.previous'])}
              onClick={() => onMonth(clock.dayStart(firstOfMonth, -1))}
              className="rounded-full"
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
            </BookingButton>
            <p aria-live="polite" className="font-sans font-bold">
              {heading}
            </p>
            <BookingButton
              variant="outline"
              size="icon"
              aria-label={labelText(labels['time.month.next'])}
              onClick={() => onMonth(clock.dayStart(firstOfMonth, daysInMonth(year, month)))}
              className="rounded-full"
            >
              <ChevronRight aria-hidden="true" className="size-4" />
            </BookingButton>
          </div>

          <div aria-hidden="true" className="grid grid-cols-7 gap-1 text-center">
            {clock.weekdayHeads().map((head, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: seven fixed columns; heads may repeat in some locales
              <span key={index} className="text-xs font-bold text-muted-foreground">
                {head}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((cell, index) => {
              if (cell === null) {
                // The blanks before the first of the month; the position is
                // the only thing that tells them apart.
                // biome-ignore lint/suspicious/noArrayIndexKey: padding cells
                return <span key={`pad-${index}`} aria-hidden="true" />;
              }
              const key = clock.dayKey(cell);
              const bookable = offered.get(key);
              const selected = key === selectedKey;
              const { day } = ymd(clock, cell);
              if (bookable === undefined) {
                return (
                  <span
                    key={key}
                    className="flex h-10 items-center justify-center rounded-md text-sm text-muted-foreground/50 tabular-nums"
                  >
                    {day}
                  </span>
                );
              }
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={selected}
                  aria-label={clock.dayLabel(bookable, now)}
                  onClick={() => onPickDay(bookable)}
                  className={cn(
                    'flex h-10 items-center justify-center rounded-md border text-sm font-bold tabular-nums transition-colors',
                    selected
                      ? 'border-primary bg-primary/10 ring-2 ring-primary'
                      : 'border-border hover:bg-muted',
                    classNames?.monthCell,
                    selected ? classNames?.monthCellSelected : undefined
                  )}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <p className="text-xs text-muted-foreground">{labels['time.month.note']}</p>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Dayparts
// ---------------------------------------------------------------------------

/** The chosen day's openings, grouped under the dayparts. A single-service chip
 * and a whole family's visit are the same chip; only its text and what a tap
 * raises differ. */
function DaypartSections({
  labels,
  clock,
  dayparts,
  daySlots,
  nearest,
  currentSlotTs,
  party,
  partyByStart,
  onPick,
  classNames,
  TimeChip,
}: {
  labels: TimeScreenLabels;
  clock: BookingClock;
  dayparts: readonly BookingDaypart[];
  daySlots: BookingSlotDto[];
  nearest: Set<number>;
  currentSlotTs: number | null;
  party: TimeScreenParty | undefined;
  partyByStart: Map<number, PartySlot>;
  onPick: (slot: BookingSlotDto) => void;
  classNames: SlotClassNames<TimeScreenSlot> | undefined;
  TimeChip: ComponentType<TimeChipProps>;
}) {
  return dayparts.map((daypart) => {
    const items = daySlots.filter((slot) => clock.daypartOf(slot.startTs) === daypart.key);
    // An empty daypart is not a heading with nothing under it — there is
    // simply no evening on that day.
    if (items.length === 0) return null;
    return (
      <section
        key={daypart.key}
        aria-labelledby={`booking-${daypart.key}`}
        className={slotClass(classNames, 'daypart', 'space-y-3')}
      >
        <h3
          id={`booking-${daypart.key}`}
          className={slotClass(classNames, 'daypartHeading', 'font-sans text-lg font-bold')}
        >
          {daypart.label}
        </h3>
        <div className="flex flex-wrap gap-2">
          {items.map((slot) => {
            const partySlot = partyByStart.get(slot.startTs);
            const current = slot.startTs === currentSlotTs;
            const isNearest = !current && nearest.has(slot.startTs);
            return (
              <TimeChip
                key={slot.startTs}
                startTs={slot.startTs}
                {...chipText(labels, clock, slot, current, partySlot, party)}
                compactLabel={undefined}
                nearest={isNearest}
                nearestLabel={labelText(labels['time.nearest'])}
                current={current}
                onPick={() => (partySlot && party ? party.onPick(partySlot) : onPick(slot))}
                className={cn(
                  DAYPART_CHIP_CLASS,
                  isNearest ? 'border-primary ring-2 ring-primary' : '',
                  classNames?.chip,
                  isNearest ? classNames?.chipNearest : undefined,
                  current ? classNames?.chipCurrent : undefined
                )}
              />
            );
          })}
        </div>
      </section>
    );
  });
}

// ---------------------------------------------------------------------------
// Empty-day cards
// ---------------------------------------------------------------------------

/**
 * «No back-to-back times on Thursday – but both can be seen at once at 15:00»,
 * with the button that takes it up. `onAccept` raises the whole `PartySlot`,
 * `mode` included, so the caller seats it side by side.
 */
function ParallelInstead({
  labels,
  clock,
  slot,
  day,
  now,
  size,
  onAccept,
  className,
}: {
  labels: TimeScreenLabels;
  clock: BookingClock;
  slot: PartySlot;
  day: number;
  now: number;
  size: number;
  onAccept: () => void;
  className?: string;
}) {
  const time = clock.formatTime(slot.startTs);
  const offer =
    size === 2 ? labels['time.parallel.offer.two'] : labels['time.parallel.offer.other'];
  return (
    <div
      className={cn(
        'space-y-3 rounded-lg border border-primary/40 bg-primary/5 px-5 py-4',
        className
      )}
    >
      <p className="text-sm">{renderLabel(offer, { day: clock.dayLabel(day, now), time })}</p>
      <BookingButton size="lg" onClick={onAccept} className="tabular-nums">
        {renderLabel(labels['time.parallel.accept'], { time })}
      </BookingButton>
    </div>
  );
}

/**
 * A day with nothing left, in four different situations:
 * - `closed` / `over` — say so, with no telephone (nobody is there, or the
 *   last start has gone);
 * - `open` — «full», with the telephone — or, when the visitor asked for one
 *   stylist, that stylist has nothing (the hours are the business's, so «full»
 *   could be false);
 * - `unknown` — the hours could not be read: «nothing free», true whatever they are.
 */
function NothingFreeCard({
  labels,
  format,
  day,
  now,
  phone,
  standing,
  stylistName,
  className,
}: {
  labels: TimeScreenLabels;
  format: BookingFormat;
  day: number;
  now: number;
  phone: string | null;
  standing: DayStanding;
  stylistName: string | null;
  className?: string;
}) {
  const dayLabel = format.clock.dayLabel(day, now);
  const cardClass = cn('rounded-lg border border-border bg-card px-5 py-4 text-sm', className);

  if (standing === 'closed' || standing === 'over') {
    return (
      <p className={cardClass}>
        {renderLabel(labels[standing === 'closed' ? 'time.empty.closed' : 'time.empty.over'], {
          day: dayLabel,
        })}
      </p>
    );
  }

  let lead = renderLabel(labels['time.empty.unknown'], { day: dayLabel });
  if (standing === 'open') {
    lead = stylistName
      ? renderLabel(labels['time.empty.stylist'], { stylist: stylistName, day: dayLabel })
      : renderLabel(labels['time.empty.full'], { day: dayLabel });
  }

  return (
    <p className={cardClass}>
      {lead}{' '}
      {phone ? (
        <>
          <a
            href={format.telHref(phone)}
            aria-label={fillLabel(labels['time.empty.callLinkAria'], { phone })}
            className="font-semibold text-primary underline underline-offset-4"
          >
            {renderLabel(labels['time.empty.callLink'], { phone })}
          </a>
          {labels['time.empty.callSuffix']}
        </>
      ) : (
        labels['time.empty.callPlain']
      )}
    </p>
  );
}

/**
 * Today's remaining gaps sit inside the business's lead time, so they are never
 * offered — but the chair may well be empty in an hour, and the visitor on the
 * pavement is the one customer most worth catching.
 */
function ShortNoticeLine({
  labels,
  format,
  phone,
  className,
}: {
  labels: TimeScreenLabels;
  format: BookingFormat;
  phone: string | null;
  className?: string;
}) {
  const sentence = labels['time.shortNotice'];
  return (
    <p className={cn('text-sm text-muted-foreground', className)}>
      {phone ? (
        <a
          href={format.telHref(phone)}
          className="font-semibold text-primary underline underline-offset-4"
        >
          {sentence}
        </a>
      ) : (
        sentence
      )}
    </p>
  );
}
