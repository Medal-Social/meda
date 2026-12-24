'use client';

import { type ComponentType, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { useNow } from '../lib/use-now.js';
import { Checkbox } from '../primitives/checkbox.js';
import { Field } from '../primitives/field.js';
import { Input } from '../primitives/input.js';
import { Textarea } from '../primitives/textarea.js';
import type { BookingFormat } from './format.js';
import { renderLabel } from './internal/label-parts.js';
import {
  BOOKING_CHECKBOX_CLASS,
  BOOKING_INPUT_CLASS,
  BOOKING_TEXTAREA_CLASS,
  BookingButton,
} from './internal/ui.js';
import { visitName } from './internal/visit.js';
import { type BookingLabel, fillLabel, labelText } from './labels.js';
import { type SlotClassNames, slotClass } from './slots.js';
import type { BookingFamilyMember, WizardAction, WizardError, WizardState } from './types.js';

/**
 * The last step of the booking wizard: contact details, who each seat is for,
 * the consents, and the button that books.
 *
 * Presentational, with the same bargain the other steps make: every answer
 * leaves as an action (`onChange`) and the caller's machine decides what it
 * means. What stays here is local UI state that is not an answer about the
 * booking — the keystrokes behind the per-child fields, which field has focus,
 * whether submit has been pressed, and a fallback submission nonce.
 */

// ---------------------------------------------------------------------------
// Labels
// ---------------------------------------------------------------------------

export const DETAILS_SCREEN_LABEL_KEYS = [
  'details.heading',
  'details.phone.label',
  /** The country code shown (not typed) before the number. Empty string hides it. */
  'details.phone.prefix',
  'details.phone.error',
  'details.name.label',
  /** Accessible name of the list of seats step 1 already named. */
  'details.known.label',
  /** `{who}` follows the bold service name: «for {who}». */
  'details.known.for',
  'details.known.self',
  'details.known.adult',
  'details.known.child',
  'details.child.name',
  'details.child.year',
  'details.child.yearPlaceholder',
  'details.email.label',
  'details.email.help',
  'details.email.lockedHelp',
  /** A malformed address (and, without `details.email.required`, a missing one). */
  'details.email.error',
  'details.notes.label',
  'details.notes.placeholder',
  'details.terms.text',
  /** Link text after the terms sentence; only drawn when `termsHref` is set. */
  'details.terms.link',
  'details.marketing.text',
  'details.error.maxParty',
  'details.error.slotTaken',
  'details.error.conflict',
  'details.error.invalidInput',
  'details.error.unconfigured',
  'details.error.upstreamError',
  'details.error.inProgress',
  /** `{phone}` — visible text and accessible name of the call link. */
  'details.call.link',
  /** The rescue sentence when there is no phone number to link. */
  'details.call.none',
  /**
   * `{price}` — the total, already formatted; `{day}` (`clock.dayLabel`) and
   * `{time}` — when the visit starts, so the button can name what it books.
   */
  'details.submit',
] as const;

/**
 * Opt-in keys for `emailRequired`. A pack may leave them out; without
 * `details.email.required` a blank address is refused with `details.email.error`.
 */
export const DETAILS_SCREEN_EMAIL_REQUIRED_LABEL_KEYS = [
  /** A blank address when `emailRequired` is set, e.g. «Enter your email address». */
  'details.email.required',
] as const;

/**
 * Opt-in keys for the form's required / optional markers and the messages a
 * pack written before them lacks. Every one may be left out:
 *
 * - without `details.required` / `details.optional` no marker is drawn (the
 *   inputs still carry `aria-required`, which does not need copy);
 * - without `details.terms.error` / `details.error.nameRequired` the refusal
 *   is explained with `details.error.invalidInput`.
 */
export const DETAILS_SCREEN_FORM_LABEL_KEYS = [
  /**
   * Drawn after the label of every field that must be filled in (the phone,
   * the terms box, and the name / e-mail when `requireName` / `emailRequired`
   * is set), e.g. «(må fylles ut)». It is part of the field's accessible name,
   * so prefer words to a lone «*», which a screen reader reads as «star».
   */
  'details.required',
  /** Drawn after the label of every field that may be left blank, e.g. «(valgfritt)». */
  'details.optional',
  /** The terms box left unticked when submit is pressed, e.g. «Du må godta vilkårene». */
  'details.terms.error',
  /** A blank name when `requireName` is set, e.g. «Skriv inn navnet ditt». */
  'details.error.nameRequired',
] as const;

export type DetailsScreenLabelKey = (typeof DETAILS_SCREEN_LABEL_KEYS)[number];
export type DetailsScreenLabels = Record<DetailsScreenLabelKey, BookingLabel> &
  Partial<
    Record<
      | (typeof DETAILS_SCREEN_EMAIL_REQUIRED_LABEL_KEYS)[number]
      | (typeof DETAILS_SCREEN_FORM_LABEL_KEYS)[number],
      BookingLabel
    >
  >;

/**
 * The label key for each failure the wizard can carry. Exported because some
 * of them (e.g. `maxParty`) are raised on earlier steps, where the shell shows
 * the same sentence — one map, so one refusal is never explained two ways.
 */
export const DETAILS_ERROR_LABEL_KEYS: Record<WizardError, DetailsScreenLabelKey> = {
  maxParty: 'details.error.maxParty',
  slotTaken: 'details.error.slotTaken',
  conflict: 'details.error.conflict',
  invalidInput: 'details.error.invalidInput',
  unconfigured: 'details.error.unconfigured',
  upstreamError: 'details.error.upstreamError',
  inProgress: 'details.error.inProgress',
};

// ---------------------------------------------------------------------------
// Submission (what `onSubmit` receives)
// ---------------------------------------------------------------------------

/** One line of the submission. Optional fields are ABSENT, never blank. */
export interface BookingSubmissionItem {
  /** The person's first service. */
  serviceId: string;
  /** The services after the first, in order, in the same visit. ABSENT for a one-service visit. */
  extraServiceIds?: string[];
  resourceId?: string;
  startTs: number;
  bookedForName?: string;
  bookedForBirthYear?: number;
  bookedForPersonId?: string;
}

/** The booking as the details step submits it. Optional fields are ABSENT, never blank. */
export interface BookingSubmission {
  items: BookingSubmissionItem[];
  contact: { phone: string; name?: string; email?: string };
  notes?: string;
  consentTerms: boolean;
  consentMarketing: boolean;
  /** Identifies the submission attempt, so a retry can be made idempotent. */
  submissionNonce?: string;
}

/** Where and with whom one basket line sits, precomputed by the caller's machine. */
export interface DetailsLine {
  startTs: number;
  /** The resource the slot RESOLVED to for this line; `null` sends none. */
  resourceId: string | null;
}

// ---------------------------------------------------------------------------
// Slots and components
// ---------------------------------------------------------------------------

/**
 * - `root` the `<section>`
 * - `heading` the `<h2>`
 * - `field` every `Field` wrapper
 * - `input` every text input and the notes textarea
 * - `childGroup` the per-line `<fieldset>` (only drawn for more than one line)
 * - `consent` the two consent rows
 * - `error` the submit-failure alert
 * - `submit` the submit button
 */
export type DetailsScreenSlot =
  | 'root'
  | 'heading'
  | 'field'
  | 'input'
  | 'childGroup'
  | 'consent'
  | 'error'
  | 'submit';

export interface FamilyChipProps {
  member: BookingFamilyMember;
  /** Both the name and the year in the fields match this member. */
  pressed: boolean;
  onPick: () => void;
}

/** One saved child offered as a single tap above the child fields. */
export function DefaultFamilyChip({ member, pressed, onPick }: FamilyChipProps) {
  return (
    <BookingButton
      variant="outline"
      size="sm"
      // Both fields, because tapping the chip writes both: a chip still
      // announced as chosen after its year was corrected would tell a screen
      // reader something the form does not say.
      aria-pressed={pressed}
      className="rounded-full"
      onClick={onPick}
    >
      {member.name}
    </BookingButton>
  );
}

export interface DetailsScreenComponents {
  FamilyChip?: ComponentType<FamilyChipProps>;
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

export interface DetailsScreenProps {
  state: WizardState;
  /** Raises `setContact`, `setItemField`, `setNotes` and `setConsent`. */
  onChange: (action: WizardAction) => void;
  onSubmit: (submission: BookingSubmission) => void;
  /**
   * One per `state.items`, in the same order: the start the machine seated
   * each line at and the resource it resolved to.
   */
  lines: readonly DetailsLine[];
  /** The whole basket's price in minor units, as the business will charge it. */
  totalOre: number;
  /** Whether the phone field holds a number the business can use. */
  phoneLooksValid: (value: string) => boolean;
  /** The phone as it is submitted and compared (e.g. national digits only). */
  normalisePhone: (value: string) => string;
  /** True while a submission is in flight: the button goes inert and `aria-busy`. */
  submitting?: boolean;
  /** The business's phone for the failure message; `null` renders the sentence unlinked. */
  phone?: string | null;
  /**
   * The submission nonce, held by the caller so it survives a remount. Absent,
   * one is minted for the life of this mount.
   */
  submissionNonce?: string;
  /** Saved children on a logged-in profile, offered as one tap each. */
  family?: readonly BookingFamilyMember[];
  /**
   * The logged-in guardian's phone. A line's saved-person id is only submitted
   * while the phone in the form normalises to this one.
   */
  guardianPhone?: string | null;
  /** When set, a link to the full terms is drawn after the terms sentence. */
  termsHref?: string | null;
  /** The e-mail is the address the guardian logged in with: shown, not editable. */
  emailReadOnly?: boolean;
  /**
   * The e-mail must be filled in: a blank address is refused like a malformed
   * one, with its own message (`details.email.required`, falling back to
   * `details.email.error`). For a business that
   * sends its confirmation and reminder by e-mail only. Default `false`: blank
   * is allowed. When set, give `details.email.help` a sentence that does not
   * call the field optional.
   */
  emailRequired?: boolean;
  /**
   * The name must be filled in: a blank name is refused when the field is
   * left and on submit, with `details.error.nameRequired` (falling back to
   * `details.error.invalidInput`), and the input carries `aria-required`.
   * Default `false`: the name is optional.
   */
  requireName?: boolean;
  /** Draw the (optional, unticked) marketing opt-in. */
  marketingConsent?: boolean;
  /**
   * Lines of room kept under each checked field while it has no error, so an
   * error that appears — the phone or name checked as the visitor leaves it —
   * moves nothing below it: not the next field, not the submit button the
   * finger is already on its way to. Defaults: `phone` 2 (its message is long
   * and wraps on a phone), `name` (only with `requireName`), `email` and
   * `terms` 1. Size `phone` for the pack's `details.phone.error` at the
   * narrowest width; `0` keeps no room (the error is inserted when it appears).
   */
  errorLines?: Partial<Record<DetailsErrorField, number>>;
  format: BookingFormat;
  labels: DetailsScreenLabels;
  classNames?: SlotClassNames<DetailsScreenSlot>;
  components?: DetailsScreenComponents;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * A random submission id. `crypto.randomUUID` only exists in secure contexts
 * (https, localhost); a plain-http origin falls back to `getRandomValues`,
 * which is available everywhere, shaped as a v4 UUID.
 */
function mintNonce(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * Deliberately loose: one `@`, something on each side, a dot in the domain,
 * no spaces. Blank passes (the field is optional unless the screen is told
 * `emailRequired`, which checks blank separately), so the only job is to catch
 * an address that cannot receive anything. Not RFC 5322 — a stricter pattern
 * rejects real addresses.
 */
export function looksLikeEmail(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed.length === 0) return true;
  // Hand-rolled rather than a regex: linear on any input, same rule as
  // /^[^\s@]+@[^\s@]+\.[^\s@]+$/.
  if (/\s/.test(trimmed)) return false;
  const at = trimmed.indexOf('@');
  if (at < 1 || at !== trimmed.lastIndexOf('@')) return false;
  const domain = trimmed.slice(at + 1);
  for (let index = 1; index < domain.length - 1; index += 1) {
    if (domain[index] === '.') return true;
  }
  return false;
}

/** The fields whose errors the screen draws, in the order a refused submit visits them. */
/**
 * The phone as typed, minus the country code the field already shows.
 *
 * Autofill (`tel`) fills the whole number, so a visitor from the shop's own
 * country would read «+47 | +47 400 00 000». A value that starts with the
 * shown code (`+47`, `0047`, spaced or not) loses it; any other code — a
 * foreign mobile — is kept whole, so it is never mistaken for a local
 * number. Country codes are prefix-free, so `+47…` is always `+47`.
 */
function withoutShownCountryCode(value: string, prefix: string | string[] | null): string {
  const code = (Array.isArray(prefix) ? prefix.join('') : (prefix ?? '')).replace(/\D/g, '');
  if (code === '') return value;
  const shown = new RegExp(`^\\s*(?:\\+|00)\\s*${code.split('').join('\\s*')}[\\s\\-.]*`);
  return shown.test(value) ? value.replace(shown, '') : value;
}

/**
 * A number written with its own country code (`+46…`, `0046…`). The shown
 * code is hidden while one is typed, or the field would read «+47 | +46 …».
 */
const OWN_CODE = /^\s*(?:\+|00)/;

const ERROR_FIELDS = ['phone', 'name', 'email', 'terms'] as const;
type ErrorField = (typeof ERROR_FIELDS)[number];
/** A field the details screen checks and draws an error under (see `errorLines`). */
export type DetailsErrorField = ErrorField;

/** The room `errorLines` keeps by default: the phone message wraps to two lines on a phone. */
const DEFAULT_ERROR_LINES: Readonly<Record<ErrorField, number>> = {
  phone: 2,
  name: 1,
  email: 1,
  terms: 1,
};

/** The child's two fields as typed — both strings, including the year. */
interface ChildInput {
  name: string;
  birthYear: string;
}

const NO_CHILD: ChildInput = { name: '', birthYear: '' };

function seedChildren(items: WizardState['items']): Record<number, ChildInput> {
  return Object.fromEntries(
    items.map((item, index) => [
      index,
      {
        name: item.bookedForName ?? '',
        birthYear: item.bookedForBirthYear === undefined ? '' : String(item.bookedForBirthYear),
      },
    ])
  );
}

/** Four digits and nothing else — `parseInt` would accept a numeric prefix. */
const FOUR_DIGITS = /^\d{4}$/;
const EARLIEST_BIRTH_YEAR = 1900;
const LATEST_BIRTH_YEAR = 2200;

/** The year as a number, or `null` for «nothing usable typed». */
function parseBirthYear(raw: string): number | null {
  const trimmed = raw.trim();
  if (!FOUR_DIGITS.test(trimmed)) return null;
  const year = Number(trimmed);
  return year >= EARLIEST_BIRTH_YEAR && year <= LATEST_BIRTH_YEAR ? year : null;
}

/** Spread into an object literal, so «nothing typed» is an absent key, not `''`. */
function present<K extends string>(key: K, value: string): Record<K, string> | undefined {
  const trimmed = value.trim();
  return trimmed.length > 0 ? ({ [key]: trimmed } as Record<K, string>) : undefined;
}

/** Who a seat step 1 already named is for, in words. */
function knownWho(state: WizardState, index: number, labels: DetailsScreenLabels): string {
  const item = state.items[index];
  if (item?.adult) {
    return state.people[index]?.key === 'self'
      ? labelText(labels['details.known.self'])
      : labelText(labels['details.known.adult']);
  }
  return item?.bookedForName ?? labelText(labels['details.known.child']);
}

/**
 * Whether step 1 already said who sits in this seat: a saved person's card
 * (`p:` / `n:`), the logged-in guardian (`self`) or a guest adult (`adult`).
 */
function isKnownChair(state: WizardState, index: number): boolean {
  const key = state.people[index]?.key ?? '';
  return key.startsWith('p:') || key.startsWith('n:') || key === 'self' || key === 'adult';
}

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

// Out here because the React Compiler (oxc 0.163) fails on a component that
// holds a function with a rest parameter.
function describedBy(...ids: (string | false | null)[]): string | undefined {
  return ids.filter(Boolean).join(' ') || undefined;
}

export function DetailsScreen({
  state,
  onChange,
  onSubmit,
  lines,
  totalOre,
  phoneLooksValid,
  normalisePhone,
  submitting = false,
  phone = null,
  submissionNonce: nonceProp,
  family,
  guardianPhone = null,
  termsHref = null,
  emailReadOnly = false,
  emailRequired = false,
  requireName = false,
  marketingConsent = false,
  errorLines,
  format,
  labels,
  classNames,
  components,
}: DetailsScreenProps) {
  const now = useNow();
  const ids = useId();
  const field = (name: string) => `${ids}-${name}`;
  const phoneRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const termsRef = useRef<HTMLInputElement>(null);

  // The text on the way to the machine's answers. Seeded from the items so a
  // visitor who steps back and returns finds the names still in the boxes;
  // keyed by index because two lines can share a service.
  const [children, setChildren] = useState<Record<number, ChildInput>>(() =>
    seedChildren(state.items)
  );
  const childAt = (index: number) => children[index] ?? NO_CHILD;

  // Minted once per mount (a lazy initialiser), never per press: a
  // double-tapped submit must carry the same nonce twice.
  // Only minted when the caller does not pass one (lazily, once per mount).
  const [ownNonce, setOwnNonce] = useState(() => (nonceProp === undefined ? mintNonce() : null));
  if (nonceProp === undefined && ownNonce === null) setOwnNonce(() => mintNonce());
  const submissionNonce = nonceProp ?? ownNonce ?? '';

  // Which field has focus: the phone error is held back while the visitor is
  // still typing and appears the moment the field is left.
  const [focused, setFocused] = useState<string | null>(null);
  // Submit is never disabled for validation, so pressing it is what explains a refusal.
  const [attempted, setAttempted] = useState(false);
  // A required name left blank is refused once the field has been left, not
  // while the visitor has yet to reach it.
  const [nameLeft, setNameLeft] = useState(false);
  // The errors a refused submit revealed. They are not alerts: submit moves
  // focus to the first of them, which reads its message as the description,
  // and announcing every one at once would talk over it. An error revealed by
  // leaving a field (nothing else moved) is an alert. Pruned once fixed, so a
  // later mistake is announced again.
  const [revealedBySubmit, setRevealedBySubmit] = useState<readonly ErrorField[]>([]);

  const phoneTyped = state.contact.phone.trim().length > 0;
  const phoneValid = phoneLooksValid(state.contact.phone);
  const emailBlank = state.contact.email.trim().length === 0;
  // Blank is its own refusal (a different sentence), not a malformed address.
  const emailMissing = emailRequired && emailBlank;
  const emailValid = looksLikeEmail(state.contact.email) && !emailMissing;
  // Only lock an address that is present and well-formed; a blank or malformed
  // one stays editable so the parent is never stuck with an unfixable field.
  const emailLocked = emailReadOnly && !emailBlank && emailValid;
  const showPhoneError = !phoneValid && (attempted || (phoneTyped && focused !== 'phone'));
  // A malformed address shows as soon as the field is left; a missing one only
  // once submit is pressed, so an untouched form does not open on an error.
  const showEmailError = emailMissing
    ? attempted
    : !emailValid && (attempted || focused !== 'email');
  const showTermsError = attempted && !state.consentTerms;
  const nameMissing = requireName && state.contact.name.trim().length === 0;
  const showNameError = nameMissing && (attempted || (nameLeft && focused !== 'name'));
  const invalid: Record<ErrorField, boolean> = {
    phone: !phoneValid,
    name: nameMissing,
    email: !emailValid,
    terms: !state.consentTerms,
  };
  const showing: Record<ErrorField, boolean> = {
    phone: showPhoneError,
    name: showNameError,
    email: showEmailError,
    terms: showTermsError,
  };

  useEffect(() => {
    const showingNow = {
      phone: showPhoneError,
      name: showNameError,
      email: showEmailError,
      terms: showTermsError,
    };
    setRevealedBySubmit((previous) => {
      const next = previous.filter((name) => showingNow[name]);
      return next.length === previous.length ? previous : next;
    });
  }, [showPhoneError, showNameError, showEmailError, showTermsError]);

  const price = format.price(totalOre);
  // `null` when the pack leaves it blank, in either form: no box, no description.
  const phonePrefix = renderLabel(labels['details.phone.prefix']);
  // Drawn beside a local number only: a foreign number carries its own code.
  const showPhonePrefix = phonePrefix !== null && !OWN_CODE.test(state.contact.phone);
  const FamilyChip = components?.FamilyChip ?? DefaultFamilyChip;

  function setContact(name: keyof WizardState['contact'], value: string) {
    onChange({ type: 'setContact', field: name, value });
  }

  /** Written to the buffer (what the field shows) and to the machine (the answer). */
  function setChild(index: number, patch: Partial<ChildInput>, personId?: string) {
    setChildren((previous) => ({
      ...previous,
      [index]: { ...(previous[index] ?? NO_CHILD), ...patch },
    }));
    if (patch.name !== undefined) {
      onChange({ type: 'setItemField', index, field: 'bookedForName', value: patch.name });
      // A family chip names a saved person; a name typed by hand may be someone
      // the business does not know.
      onChange({
        type: 'setItemField',
        index,
        field: 'bookedForPersonId',
        value: personId ?? null,
      });
    }
    if (patch.birthYear !== undefined) {
      onChange({
        type: 'setItemField',
        index,
        field: 'bookedForBirthYear',
        value: parseBirthYear(patch.birthYear),
      });
    }
  }

  function submissionItems(startTs: number): BookingSubmissionItem[] {
    // A saved person's id is only valid under the number of the guardian who owns them.
    const ownPhone =
      guardianPhone !== null &&
      normalisePhone(guardianPhone) === normalisePhone(state.contact.phone);
    return state.items.map((item, index) => {
      const child = childAt(index);
      const birthYear = parseBirthYear(child.birthYear);
      const line = lines[index];
      const resourceId = line?.resourceId ?? null;
      return {
        serviceId: item.service.id,
        ...(item.extraServices && item.extraServices.length > 0
          ? { extraServiceIds: item.extraServices.map((service) => service.id) }
          : {}),
        ...(resourceId === null ? {} : { resourceId }),
        startTs: line?.startTs ?? startTs,
        ...present(
          'bookedForName',
          isKnownChair(state, index) ? (item.bookedForName ?? '') : child.name
        ),
        ...(birthYear === null ? {} : { bookedForBirthYear: birthYear }),
        ...(ownPhone && item.bookedForPersonId
          ? { bookedForPersonId: item.bookedForPersonId }
          : {}),
      };
    });
  }

  function handleSubmit() {
    setAttempted(true);
    // Everything wrong is about to show: quiet, but for focus (see `revealedBySubmit`).
    setRevealedBySubmit(ERROR_FIELDS.filter((name) => invalid[name]));

    // Unreachable through the wizard, but submitting without a slot would book 1970.
    if (state.startTs === null) return;

    // Focus rather than scroll: it moves the viewport, puts the caret where the
    // fix is needed, and works for whoever is not looking at the screen.
    if (!phoneValid) {
      phoneRef.current?.focus();
      return;
    }
    if (nameMissing) {
      nameRef.current?.focus();
      return;
    }
    if (!emailValid) {
      emailRef.current?.focus();
      return;
    }
    if (!state.consentTerms) {
      termsRef.current?.focus();
      return;
    }

    onSubmit({
      items: submissionItems(state.startTs),
      contact: {
        phone: normalisePhone(state.contact.phone),
        ...present('name', state.contact.name),
        ...present('email', state.contact.email),
      },
      ...present('notes', state.notes),
      consentTerms: state.consentTerms,
      consentMarketing: state.consentMarketing,
      submissionNonce,
    });
  }

  /**
   * A label's text with the required / optional marker after it, when the
   * pack has one. `null`: a field that is neither (a locked address).
   */
  const marked = (text: BookingLabel, required: boolean | null) => {
    if (required === null) return <MarkedLabel text={text} marker={undefined} />;
    const marker = required ? labels['details.required'] : labels['details.optional'];
    return <MarkedLabel text={text} marker={marker} />;
  };
  /**
   * A field's error as the screen draws every one: an id to describe the
   * field by, and an alert unless a submit revealed it (see `revealedBySubmit`).
   * Its slot is drawn whether or not there is an error (see `errorLines`), so
   * the message appearing moves nothing; only the message comes and goes.
   */
  const error = (name: ErrorField, label: BookingLabel, className?: string) => (
    <Field.Error
      id={field(`${name}-error`)}
      role={revealedBySubmit.includes(name) ? undefined : 'alert'}
      className={className}
      // A name that is never required never has an error to make room for.
      lines={
        name === 'name' && !requireName ? 0 : (errorLines?.[name] ?? DEFAULT_ERROR_LINES[name])
      }
    >
      {showing[name] ? label : null}
    </Field.Error>
  );

  const inputClass = (...extra: string[]) =>
    slotClass(classNames, 'input', BOOKING_INPUT_CLASS, ...extra);
  const fieldClass = slotClass(classNames, 'field');

  return (
    <section
      aria-labelledby="booking-details-heading"
      className={slotClass(classNames, 'root', 'space-y-6')}
    >
      <h2
        id="booking-details-heading"
        tabIndex={-1}
        className={slotClass(
          classNames,
          'heading',
          'font-sans text-2xl font-bold outline-none md:text-3xl'
        )}
      >
        {labels['details.heading']}
      </h2>

      <Field className={fieldClass}>
        <Field.Label htmlFor={field('phone')}>
          {marked(labels['details.phone.label'], true)}
        </Field.Label>
        {/* The home country code is shown, so a local number needs none
            typed — but a visitor with a foreign mobile types theirs, so the
            keypad is `tel` (it has a «+») and autofill fills the whole number.
            The shown code is dropped from what was filled or typed
            (`withoutShownCountryCode`); a foreign code is kept, so a Danish
            +45 number is never filled as eight «Norwegian» digits, and the
            shown code is hidden while the value carries its own.
            `aria-describedby` rather than `aria-hidden`: the prefix is
            information. */}
        <div className="flex items-stretch">
          {showPhonePrefix && (
            <span
              id={field('phone-prefix')}
              className="flex h-12 items-center rounded-l-[4px] border border-r-0 border-input bg-muted px-4 text-base text-muted-foreground"
            >
              {phonePrefix}
            </span>
          )}
          <Input
            id={field('phone')}
            ref={phoneRef}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            className={inputClass(showPhonePrefix ? 'rounded-l-none' : '')}
            value={state.contact.phone}
            aria-describedby={describedBy(
              showPhonePrefix ? field('phone-prefix') : null,
              showPhoneError && field('phone-error')
            )}
            aria-required="true"
            aria-invalid={showPhoneError || undefined}
            onFocus={() => setFocused('phone')}
            onBlur={() => setFocused(null)}
            onChange={(event) =>
              setContact('phone', withoutShownCountryCode(event.target.value, phonePrefix))
            }
          />
        </div>
        {error('phone', labels['details.phone.error'])}
      </Field>

      <Field className={fieldClass}>
        <Field.Label htmlFor={field('name')}>
          {marked(labels['details.name.label'], requireName)}
        </Field.Label>
        <Input
          id={field('name')}
          ref={nameRef}
          autoComplete="name"
          className={inputClass()}
          value={state.contact.name}
          aria-required={requireName || undefined}
          aria-describedby={describedBy(showNameError && field('name-error'))}
          aria-invalid={showNameError || undefined}
          onFocus={() => setFocused('name')}
          onBlur={() => {
            setFocused(null);
            setNameLeft(true);
          }}
          onChange={(event) => setContact('name', event.target.value)}
        />
        {error(
          'name',
          labels['details.error.nameRequired'] ?? labels['details.error.invalidInput']
        )}
      </Field>

      {state.items.some((_, index) => isKnownChair(state, index)) && (
        <ul aria-label={labelText(labels['details.known.label'])} className="space-y-1 text-sm">
          {state.items.map((item, index) =>
            isKnownChair(state, index) ? (
              // biome-ignore lint/suspicious/noArrayIndexKey: two lines can share a service; the index is the identity
              <li key={index}>
                <span className="font-semibold">{visitName(item)}</span>{' '}
                {renderLabel(labels['details.known.for'], { who: knownWho(state, index, labels) })}
              </li>
            ) : null
          )}
        </ul>
      )}

      {state.items.map((item, index) =>
        // A seat step 1 already named is not asked again: a second answer could disagree.
        isKnownChair(state, index) ? null : (
          <ChildFields
            // biome-ignore lint/suspicious/noArrayIndexKey: two lines can share a service; the index is the identity
            key={index}
            legend={state.items.length > 1 ? visitName(item) : null}
            nameId={field(`child-name-${index}`)}
            yearId={field(`child-year-${index}`)}
            value={childAt(index)}
            family={family}
            labels={labels}
            classNames={classNames}
            marked={(text) => marked(text, false)}
            FamilyChip={FamilyChip}
            onChange={(patch, personId) => setChild(index, patch, personId)}
          />
        )
      )}

      <Field className={fieldClass}>
        <Field.Label htmlFor={field('email')}>
          {/* A locked address is not a question, so it gets no marker. */}
          {marked(labels['details.email.label'], emailLocked ? null : emailRequired)}
        </Field.Label>
        <Input
          id={field('email')}
          ref={emailRef}
          type="email"
          autoComplete="email"
          className={inputClass()}
          value={state.contact.email}
          required={emailRequired || undefined}
          aria-required={emailRequired || undefined}
          readOnly={emailLocked || undefined}
          aria-readonly={emailLocked || undefined}
          // The error joins the help text, so a screen reader landing on the
          // invalid field (submit focuses it) hears how to fix it.
          aria-describedby={describedBy(
            field('email-help'),
            showEmailError && field('email-error')
          )}
          aria-invalid={showEmailError || undefined}
          onFocus={() => setFocused('email')}
          onBlur={() => setFocused(null)}
          onChange={(event) => setContact('email', event.target.value)}
        />
        <Field.Description id={field('email-help')}>
          {emailLocked ? labels['details.email.lockedHelp'] : labels['details.email.help']}
        </Field.Description>
        {error(
          'email',
          emailMissing
            ? (labels['details.email.required'] ?? labels['details.email.error'])
            : labels['details.email.error']
        )}
      </Field>

      <Field className={fieldClass}>
        <Field.Label htmlFor={field('notes')}>
          {marked(labels['details.notes.label'], false)}
        </Field.Label>
        <Textarea
          id={field('notes')}
          rows={3}
          className={slotClass(classNames, 'input', BOOKING_TEXTAREA_CLASS)}
          placeholder={labelText(labels['details.notes.placeholder'])}
          value={state.notes}
          onChange={(event) => onChange({ type: 'setNotes', value: event.target.value })}
        />
      </Field>

      <Field orientation="horizontal" className={slotClass(classNames, 'consent')}>
        <Checkbox
          id={field('terms')}
          ref={termsRef}
          className={BOOKING_CHECKBOX_CLASS}
          checked={state.consentTerms}
          aria-required="true"
          aria-invalid={showTermsError || undefined}
          aria-describedby={describedBy(showTermsError && field('terms-error'))}
          onCheckedChange={(accepted) => onChange({ type: 'setConsent', which: 'terms', accepted })}
        />
        <Field.Label htmlFor={field('terms')} className="cursor-pointer font-normal">
          {marked(labels['details.terms.text'], true)}
        </Field.Label>
        {termsHref && (
          <a
            href={termsHref}
            className="col-start-2 text-sm font-semibold text-primary underline underline-offset-4"
          >
            {labels['details.terms.link']}
          </a>
        )}
        {error(
          'terms',
          labels['details.terms.error'] ?? labels['details.error.invalidInput'],
          'col-start-2'
        )}
      </Field>

      {marketingConsent && (
        <Field orientation="horizontal" className={slotClass(classNames, 'consent')}>
          {/* Unticked unless the visitor ticks it: a pre-ticked box is not consent. */}
          <Checkbox
            id={field('marketing')}
            className={BOOKING_CHECKBOX_CLASS}
            checked={state.consentMarketing}
            onCheckedChange={(accepted) =>
              onChange({ type: 'setConsent', which: 'marketing', accepted })
            }
          />
          <Field.Label htmlFor={field('marketing')} className="cursor-pointer font-normal">
            {labels['details.marketing.text']}
          </Field.Label>
        </Field>
      )}

      {/* Enabled with an invalid form on purpose: a greyed-out submit names no
          field. `submitting` is the exception — the double-tap courtesy. */}
      <BookingButton
        size="lg"
        className={slotClass(classNames, 'submit', 'w-full')}
        disabled={submitting}
        aria-busy={submitting || undefined}
        onClick={handleSubmit}
      >
        {renderLabel(labels['details.submit'], {
          price,
          day: state.startTs === null ? '' : format.clock.dayLabel(state.startTs, now),
          time: state.startTs === null ? '' : format.clock.formatTime(state.startTs),
        })}
      </BookingButton>

      {/* Under the button, not above it: the failure arrives after the tap,
          and above it would push the button down while the finger is still
          there. Here it moves nothing the visitor is reaching for. */}
      {state.error && (
        <SubmitFailure
          error={state.error}
          phone={phone}
          format={format}
          labels={labels}
          className={slotClass(
            classNames,
            'error',
            'rounded-lg border border-destructive/40 bg-destructive/10 px-5 py-3 text-sm'
          )}
        />
      )}
    </section>
  );
}

/**
 * The name and birth year for one line. Wrapped in a fieldset only when there
 * is more than one line: two identically labelled fields with nothing between
 * them is how one child's name lands on the other's booking.
 */
function ChildFields({
  legend,
  nameId,
  yearId,
  value,
  family,
  labels,
  classNames,
  marked,
  FamilyChip,
  onChange,
}: {
  legend: string | null;
  nameId: string;
  yearId: string;
  value: ChildInput;
  family?: readonly BookingFamilyMember[];
  labels: DetailsScreenLabels;
  classNames?: SlotClassNames<DetailsScreenSlot>;
  /** The label's text with the optional marker, when the pack has one. */
  marked: (text: BookingLabel) => ReactNode;
  FamilyChip: ComponentType<FamilyChipProps>;
  onChange: (patch: Partial<ChildInput>, personId?: string) => void;
}) {
  const fields = (
    // Side by side: the year qualifies the name.
    <div className="grid grid-cols-[1fr_7rem] gap-3">
      <Field className={slotClass(classNames, 'field')}>
        <Field.Label htmlFor={nameId}>{marked(labels['details.child.name'])}</Field.Label>
        <Input
          id={nameId}
          className={slotClass(classNames, 'input', BOOKING_INPUT_CLASS)}
          value={value.name}
          onChange={(event) => onChange({ name: event.target.value })}
        />
      </Field>
      <Field className={slotClass(classNames, 'field')}>
        <Field.Label htmlFor={yearId}>{marked(labels['details.child.year'])}</Field.Label>
        {/* Text with a numeric keypad rather than `type="number"`: no spinner
            to nudge a birth year, and an emptied field stays a string. */}
        <Input
          id={yearId}
          inputMode="numeric"
          maxLength={4}
          className={slotClass(classNames, 'input', BOOKING_INPUT_CLASS)}
          placeholder={labelText(labels['details.child.yearPlaceholder'])}
          value={value.birthYear}
          onChange={(event) => onChange({ birthYear: event.target.value })}
        />
      </Field>
    </div>
  );

  const withSuggestions = (
    <div className="space-y-3">
      {family !== undefined && family.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {family.map((member) => (
            <FamilyChip
              key={`${member.name}-${member.birthYear}`}
              member={member}
              pressed={value.name === member.name && value.birthYear === String(member.birthYear)}
              onPick={() =>
                onChange(
                  { name: member.name, birthYear: String(member.birthYear) },
                  member.personId
                )
              }
            />
          ))}
        </div>
      )}
      {fields}
    </div>
  );

  if (legend === null) return withSuggestions;
  return (
    <fieldset
      className={slotClass(
        classNames,
        'childGroup',
        'space-y-2 rounded-lg border border-border px-5 py-4'
      )}
    >
      <legend className="px-1 font-sans text-sm font-bold text-muted-foreground">{legend}</legend>
      {withSuggestions}
    </fieldset>
  );
}

/**
 * A field's label text, with the required / optional marker after it when the
 * pack has one. Text and marker sit in one `<span>`: `Field.Label` is a flex
 * row, and as two flex items a wrapped sentence would push the marker into a
 * column of its own instead of after the last word. The space is a real text
 * node, so the accessible name does not run the two words together. Without a
 * marker the text renders exactly as before.
 */
function MarkedLabel({ text, marker }: { text: BookingLabel; marker: BookingLabel | undefined }) {
  const markerText = marker === undefined ? null : renderLabel(marker);
  if (!markerText) return <>{text}</>;
  return (
    <span>
      {text}{' '}
      <span data-slot="field-marker" className="font-normal text-muted-foreground">
        {markerText}
      </span>
    </span>
  );
}

/**
 * A failed submit must not be silent: announced (nothing else on the screen
 * moved), and it offers the phone, because what reaches here is what the
 * visitor cannot fix by trying harder.
 */
function SubmitFailure({
  error,
  phone,
  format,
  labels,
  className,
}: {
  error: WizardError;
  phone: string | null;
  format: BookingFormat;
  labels: DetailsScreenLabels;
  className: string;
}) {
  const template = labels['details.call.link'];
  const call = phone ? fillLabel(template, { phone }) : null;
  // It arrives under the submit button, which on a phone can sit at the
  // bottom of the screen: bring it into view, as little as it takes, so a
  // failed booking is never silent. Optional call: absent in jsdom.
  const ref = useRef<HTMLParagraphElement>(null);
  // Again for each new failure: a retry that fails differently is news too.
  useEffect(() => {
    if (error) ref.current?.scrollIntoView?.({ block: 'nearest' });
  }, [error]);
  return (
    <p ref={ref} role="alert" className={className}>
      {labels[DETAILS_ERROR_LABEL_KEYS[error]]}{' '}
      {phone && call ? (
        <a
          href={format.telHref(phone)}
          aria-label={call}
          className="font-semibold text-primary underline underline-offset-4"
        >
          {renderLabel(template, { phone })}
        </a>
      ) : (
        labels['details.call.none']
      )}
    </p>
  );
}
