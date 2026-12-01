import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { demoDaypartsNb, demoFormatNb } from '../../../src/booking/__stories__/fixtures.js';
import { manageLabelsNb } from '../../../src/booking/__stories__/labels.time.js';
import {
  MANAGE_SCREEN_MOVE_LABEL_KEYS,
  type ManagePricing,
  type ManageResult,
  ManageScreen,
  type ManageScreenProps,
} from '../../../src/booking/manage-screen.js';
import { DefaultTimeChip } from '../../../src/booking/time-screen.js';
import type { BookingManageDto, BookingSlotDto } from '../../../src/booking/types.js';

const exactly = (text: string) => text;
const NBSP = '\u00A0';
const HOUR = 3_600_000;
const WINDOW_HOURS = 24;

const pad = (value: number) => String(value).padStart(2, '0');
/** An Oslo wall-clock instant in September 2026 (CEST). */
const oslo = (day: number, hour: number, minute = 0) =>
  Date.parse(`2026-09-${pad(day)}T${pad(hour)}:${pad(minute)}:00+02:00`);

/** Monday 14 September 2026, 15:00 in Oslo. */
const NOW = oslo(14, 15);

/**
 * A booking that starts `inMs` from NOW, with `canCancel` / `canReschedule`
 * computed the way the engine does — confirmed, and at least the window before
 * start — because the screen relays them rather than owning a policy clock.
 */
function bookingStartingIn(
  inMs: number,
  overrides: Partial<BookingManageDto> = {}
): BookingManageDto {
  const startTs = NOW + inMs;
  const status = overrides.status ?? 'confirmed';
  const open = status === 'confirmed' && NOW <= startTs - WINDOW_HOURS * HOUR;
  return {
    bookingId: 'bk_1',
    status,
    rescheduledFromId: null,
    startTs,
    endTs: startTs + 30 * 60_000,
    serviceId: 'svc-kids',
    serviceName: 'Barneklipp',
    resourceId: 'res-ada',
    resourceName: 'Ada',
    bookedForName: 'Jonas',
    partySequenceId: null,
    amountOre: 49_000,
    cancelWindowHours: WINDOW_HOURS,
    rescheduleWindowHours: WINDOW_HOURS,
    canCancel: open,
    canReschedule: open,
    ...overrides,
  };
}

/** Two Thursday openings and two Saturday ones; never the booking's own 15:00. */
const AVAILABILITY: BookingSlotDto[] = [
  { startTs: oslo(17, 12), resourceId: 'res-ada' },
  { startTs: oslo(17, 16, 30), resourceId: 'res-ada' },
  { startTs: oslo(19, 12), resourceId: 'res-ada' },
  { startTs: oslo(19, 14), resourceId: 'res-ada' },
];

/** 490 kr, 539 kr at the weekend. */
const PRICING: ManagePricing = {
  priceAt: (ts) => (demoFormatNb.clock.isWeekend(ts) ? 53_900 : 49_000),
  weekendSurchargePct: 10,
};

const ok = async (): Promise<ManageResult> => ({ ok: true, manageHref: '/manage/new-link' });

function setup(overrides: Partial<ManageScreenProps> = {}) {
  const onCancel = vi.fn<ManageScreenProps['onCancel']>(ok);
  const onReschedule = vi.fn<ManageScreenProps['onReschedule']>(ok);
  const onRequestSlots = vi.fn();
  const props: ManageScreenProps = {
    labels: manageLabelsNb,
    format: demoFormatNb,
    dayparts: demoDaypartsNb,
    booking: bookingStartingIn(72 * HOUR),
    bookingHref: '/book',
    portalHref: '/account',
    reschedule: { slots: AVAILABILITY },
    onRequestSlots,
    onCancel,
    onReschedule,
    now: NOW,
    ...overrides,
  };
  const utils = render(<ManageScreen {...props} />);
  return {
    ...utils,
    props,
    onCancel: (overrides.onCancel as typeof onCancel | undefined) ?? onCancel,
    onReschedule: (overrides.onReschedule as typeof onReschedule | undefined) ?? onReschedule,
    onRequestSlots:
      (overrides.onRequestSlots as typeof onRequestSlots | undefined) ?? onRequestSlots,
    rerenderWith: (next: Partial<ManageScreenProps>) =>
      utils.rerender(<ManageScreen {...props} {...next} />),
  };
}

const L = manageLabelsNb;

async function pickNewSlot(name: RegExp | string) {
  fireEvent.click(screen.getByRole('button', { name: L['manage.change'] }));
  fireEvent.click(await screen.findByRole('button', { name }));
}

describe('ManageScreen', () => {
  it('names the stylist the way the stylist step did, not by an admin label', () => {
    setup({ booking: bookingStartingIn(72 * HOUR, { resourceName: 'ada (Demo)' }) });
    expect(
      screen.getByText(`tor. 17. sep. kl. 15:00 hos Ada · 490${NBSP}kr`, { normalizer: exactly })
    ).toBeInTheDocument();
  });

  it('shows the appointment: who, what, when, with whom and the price', () => {
    setup();
    expect(screen.getByText('Jonas – Barneklipp')).toBeInTheDocument();
    expect(
      screen.getByText(`tor. 17. sep. kl. 15:00 hos Ada · 490${NBSP}kr`, { normalizer: exactly })
    ).toBeInTheDocument();
  });

  it('drops a stylist the catalogue no longer knows, and the engine’s placeholder service name', () => {
    setup({
      booking: bookingStartingIn(72 * HOUR, {
        resourceName: 'Unknown resource',
        serviceName: 'Unknown service',
      }),
    });
    expect(screen.getByText('Jonas – Time')).toBeInTheDocument();
    expect(
      screen.getByText(`tor. 17. sep. kl. 15:00 · 490${NBSP}kr`, { normalizer: exactly })
    ).toBeInTheDocument();
  });

  it('says when free changes end, and how long that leaves', async () => {
    setup({ booking: bookingStartingIn(51 * HOUR) });
    expect(screen.getByText(/Gratis å endre fram til tir\. 15\. sep\. kl\. 18:00/)).toBeVisible();
    expect(await screen.findByText(/\(om 1 dag og 3 timer\)/)).toBeVisible();
  });

  it('takes the rejected slot off the screen while it re-reads', async () => {
    const onReschedule = vi.fn(
      async (): Promise<ManageResult> => ({ ok: false, code: 'slotTaken' })
    );
    const { onRequestSlots, rerenderWith } = setup({ onReschedule });

    await pickNewSlot(/16:30/);
    fireEvent.click(screen.getByRole('button', { name: L['manage.move.confirm'] }));

    // Back on the picker, the refresh asked for, and the chip that just lost
    // is not sitting there waiting to be tapped again.
    await waitFor(() => expect(onRequestSlots).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('alert')).toHaveTextContent(L['manage.error.slotTaken']);
    expect(screen.queryByRole('button', { name: /16:30/ })).toBeNull();
    expect(screen.getByText(L['manage.reschedule.loading'])).toBeInTheDocument();

    // The caller answers with a fresh array.
    rerenderWith({ reschedule: { slots: [...AVAILABILITY] } });
    expect(await screen.findByRole('button', { name: /16:30/ })).toBeInTheDocument();
  });

  it('retries the openings after a failed refresh, instead of sticking', async () => {
    const onReschedule = vi.fn(
      async (): Promise<ManageResult> => ({ ok: false, code: 'slotTaken' })
    );
    const { onRequestSlots, rerenderWith } = setup({ onReschedule });

    await pickNewSlot(/16:30/);
    fireEvent.click(screen.getByRole('button', { name: L['manage.move.confirm'] }));
    await waitFor(() => expect(onRequestSlots).toHaveBeenCalledTimes(1));

    // The refresh fails, with the stale array still held by the caller.
    rerenderWith({ reschedule: { slots: AVAILABILITY, failed: true } });
    expect(await screen.findByText(/Vi får ikke hentet ledige tider/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: L['manage.back'] }));
    fireEvent.click(screen.getByRole('button', { name: L['manage.change'] }));
    expect(onRequestSlots).toHaveBeenCalledTimes(2);

    rerenderWith({ reschedule: { slots: [...AVAILABILITY] } });
    expect(await screen.findByRole('button', { name: /16:30/ })).toBeInTheDocument();
  });

  it('asks for the openings on entering the time step only when there are none', () => {
    const { onRequestSlots, rerenderWith } = setup({ reschedule: { slots: null } });
    fireEvent.click(screen.getByRole('button', { name: L['manage.change'] }));
    expect(onRequestSlots).toHaveBeenCalledTimes(1);
    expect(screen.getByText(L['manage.reschedule.loading'])).toBeInTheDocument();

    rerenderWith({ reschedule: { slots: AVAILABILITY } });
    fireEvent.click(screen.getByRole('button', { name: L['manage.back'] }));
    fireEvent.click(screen.getByRole('button', { name: L['manage.change'] }));
    expect(onRequestSlots).toHaveBeenCalledTimes(1);
  });

  it('links the calendar entry the caller built, as a download', () => {
    setup({ icsHref: 'data:text/calendar;charset=utf-8,BEGIN', icsFileName: 'appointment.ics' });
    const link = screen.getByRole('link', { name: L['manage.calendar'] });
    expect(link).toHaveAttribute('href', 'data:text/calendar;charset=utf-8,BEGIN');
    expect(link).toHaveAttribute('download', 'appointment.ics');
  });

  it('draws no calendar link without an href', () => {
    setup();
    expect(screen.queryByRole('link', { name: L['manage.calendar'] })).toBeNull();
  });

  it('swaps both actions for a phone number inside the window', () => {
    setup({ booking: bookingStartingIn(2 * HOUR), phone: '22334455' });
    expect(screen.queryByRole('button', { name: L['manage.change'] })).toBeNull();
    expect(screen.getByRole('link', { name: /Ring for å endre/ })).toHaveAttribute(
      'href',
      expect.stringContaining('tel:')
    );
  });

  it('also loses cancel, and says what to do instead', () => {
    setup({ booking: bookingStartingIn(2 * HOUR), phone: '22 33 44 55' });
    expect(screen.queryByRole('button', { name: L['manage.cancel'] })).toBeNull();
    expect(screen.getByRole('link', { name: /Ring for å avbestille/ })).toHaveAttribute(
      'href',
      'tel:22334455'
    );
    expect(screen.getByText(/Under 24 timer igjen/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'ring oss på 22 33 44 55' })).toBeInTheDocument();
  });

  it('renders the same sentences unlinked when there is no number', () => {
    setup({ booking: bookingStartingIn(2 * HOUR), phone: null });
    expect(screen.getByText(/Ring for å endre/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Ring for å endre/ })).toBeNull();
    expect(
      screen.getByText('Under 24 timer igjen – ring oss, så finner vi ut av det.')
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /ring oss/i })).toBeNull();
  });

  it('reads the engine’s verdict rather than the clock', () => {
    setup({ booking: bookingStartingIn(72 * HOUR, { canCancel: false }) });
    expect(screen.queryByRole('button', { name: L['manage.cancel'] })).toBeNull();
    expect(screen.getByRole('button', { name: L['manage.change'] })).toBeInTheDocument();
  });

  it('offers a rebook link immediately after cancelling', async () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: L['manage.cancel'] }));
    fireEvent.click(screen.getByRole('button', { name: L['manage.cancel.confirm'] }));
    expect(
      await screen.findByRole('link', { name: L['manage.cancelled.findNew'] })
    ).toHaveAttribute('href', '/book');
  });

  it('asks the cancellation question with the window in it', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: L['manage.cancel'] }));
    expect(
      screen.getByText(
        "Avbestille Jonas' time tor. 17. sep. kl. 15:00? Det er gratis fram til 24 t før."
      )
    ).toBeInTheDocument();
  });

  it('writes the possessive for a name that does not end in s', () => {
    setup({ booking: bookingStartingIn(72 * HOUR, { bookedForName: 'Mia' }) });
    fireEvent.click(screen.getByRole('button', { name: L['manage.cancel'] }));
    expect(screen.getByText(/^Avbestille Mias time/)).toBeInTheDocument();
  });

  it('sends no reason when no chip was tapped, and the chip when one was', async () => {
    const first = setup();
    fireEvent.click(screen.getByRole('button', { name: L['manage.cancel'] }));
    fireEvent.click(screen.getByRole('button', { name: L['manage.cancel.confirm'] }));
    await screen.findByRole('link', { name: L['manage.cancelled.findNew'] });
    expect(first.onCancel).toHaveBeenCalledWith(null);
    first.unmount();

    const second = setup();
    fireEvent.click(screen.getByRole('button', { name: L['manage.cancel'] }));
    const illness = screen.getByRole('button', { name: L['manage.cancel.reason.illness'] });
    fireEvent.click(illness);
    expect(illness).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: L['manage.cancel.confirm'] }));
    await screen.findByRole('link', { name: L['manage.cancelled.findNew'] });
    expect(second.onCancel).toHaveBeenCalledWith(L['manage.cancel.reason.illness']);
  });

  it('clears a reason when its chip is tapped again', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: L['manage.cancel'] }));
    const other = screen.getByRole('button', { name: L['manage.cancel.reason.other'] });
    fireEvent.click(other);
    fireEvent.click(other);
    expect(other).toHaveAttribute('aria-pressed', 'false');
  });

  it('«keep the appointment» leaves the booking alone', () => {
    const { onCancel } = setup();
    fireEvent.click(screen.getByRole('button', { name: L['manage.cancel'] }));
    fireEvent.click(screen.getByRole('button', { name: L['manage.cancel.keep'] }));
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: L['manage.cancel'] })).toBeInTheDocument();
  });

  it('raises one cancellation for a double-tapped confirm', async () => {
    let settle: (result: ManageResult) => void = () => {};
    const onCancel = vi.fn(
      () =>
        new Promise<ManageResult>((resolve) => {
          settle = resolve;
        })
    );
    setup({ onCancel });
    fireEvent.click(screen.getByRole('button', { name: L['manage.cancel'] }));
    const confirm = screen.getByRole('button', { name: L['manage.cancel.confirm'] });
    fireEvent.click(confirm);
    expect(confirm).toBeDisabled();
    fireEvent.click(confirm);
    await act(async () => settle({ ok: true }));
    await screen.findByRole('link', { name: L['manage.cancelled.findNew'] });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('shows «something went wrong» when a callback throws', async () => {
    setup({ onCancel: vi.fn(async () => Promise.reject(new Error('offline'))), phone: '22334455' });
    fireEvent.click(screen.getByRole('button', { name: L['manage.cancel'] }));
    fireEvent.click(screen.getByRole('button', { name: L['manage.cancel.confirm'] }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Noe gikk galt. Prøv igjen, eller ring oss på 22334455.'
    );
    expect(screen.getByRole('button', { name: L['manage.cancel.confirm'] })).not.toBeDisabled();
  });

  it('marks the current hour in the time step and does not offer it as a move', async () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: L['manage.change'] }));
    const marker = await screen.findByRole('button', { name: /Din time nå/ });
    expect(marker).toBeDisabled();
    expect(marker.textContent).toContain('15:00');
  });

  it('asks one question before moving, and names both ends of it', async () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: L['manage.change'] }));
    fireEvent.click(await screen.findByRole('button', { name: 'lør. 19.' }));
    fireEvent.click(screen.getByRole('button', { name: '12:00' }));
    expect(
      screen.getByText(
        "Flytte Jonas' time fra tor. 17. sep. 15:00 til lør. 19. sep. 12:00 hos Ada?"
      )
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: L['manage.move.confirm'] })).toBeInTheDocument();
  });

  it('warns about the weekend price only when the new slot costs more', async () => {
    const first = setup({ pricing: PRICING });
    await pickNewSlot(/^16:30$/);
    expect(screen.queryByText(/helgetillegg/)).toBeNull();
    first.unmount();

    setup({ pricing: PRICING });
    fireEvent.click(screen.getByRole('button', { name: L['manage.change'] }));
    fireEvent.click(await screen.findByRole('button', { name: 'lør. 19.' }));
    fireEvent.click(screen.getByRole('button', { name: '12:00' }));
    expect(
      screen.getByText(`Merk: lørdagspris 539${NBSP}kr (+10${NBSP}% helgetillegg)`, {
        normalizer: exactly,
      })
    ).toBeInTheDocument();
  });

  it('says nothing about the surcharge when the booking was already on a Saturday', async () => {
    setup({
      booking: bookingStartingIn(oslo(19, 12) - NOW, { amountOre: 53_900 }),
      pricing: PRICING,
    });
    await pickNewSlot(/^14:00$/);
    expect(screen.getByText(/^Flytte Jonas' time fra lør\. 19\. sep\. 12:00/)).toBeInTheDocument();
    expect(screen.queryByText(/helgetillegg/)).toBeNull();
  });

  it('moves the appointment and links the new manage page', async () => {
    const { onReschedule } = setup();
    await pickNewSlot(/^12:00$/);
    fireEvent.click(screen.getByRole('button', { name: L['manage.move.confirm'] }));
    expect(await screen.findByText('Timen er flyttet til tor. 17. sep. kl. 12:00.')).toBeVisible();
    expect(onReschedule).toHaveBeenCalledWith(AVAILABILITY[0]);
    expect(screen.getByRole('link', { name: L['manage.moved.view'] })).toHaveAttribute(
      'href',
      '/manage/new-link'
    );
  });

  it('does not invent a link when the move came back without a new one', async () => {
    setup({
      onReschedule: vi.fn(async (): Promise<ManageResult> => ({ ok: true })),
      phone: '22334455',
    });
    await pickNewSlot(/^12:00$/);
    fireEvent.click(screen.getByRole('button', { name: L['manage.move.confirm'] }));
    expect(await screen.findByText(/Timen er flyttet til/)).toBeVisible();
    expect(screen.queryByRole('link', { name: L['manage.moved.view'] })).toBeNull();
    expect(screen.getByText(/Endringen er lagret/)).toBeInTheDocument();
  });

  it('sends the visitor back to the time step when the new slot went first', async () => {
    const { rerenderWith } = setup({
      onReschedule: vi.fn(async (): Promise<ManageResult> => ({ ok: false, code: 'slotTaken' })),
    });
    await pickNewSlot(/^12:00$/);
    fireEvent.click(screen.getByRole('button', { name: L['manage.move.confirm'] }));
    expect(await screen.findByRole('alert')).toHaveTextContent(L['manage.error.slotTaken']);
    rerenderWith({ reschedule: { slots: AVAILABILITY.slice(1) } });
    expect(screen.getByRole('heading', { name: L['time.heading'] })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: L['manage.move.confirm'] })).toBeNull();
  });

  it('stays on the confirm with the error when the window has closed', async () => {
    setup({
      onReschedule: vi.fn(async (): Promise<ManageResult> => ({ ok: false, code: 'windowPassed' })),
      phone: '22334455',
    });
    await pickNewSlot(/^12:00$/);
    fireEvent.click(screen.getByRole('button', { name: L['manage.move.confirm'] }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Det er for kort tid igjen til å endre selv – ring oss på 22334455.'
    );
    expect(screen.getByRole('button', { name: L['manage.move.confirm'] })).toBeInTheDocument();
  });

  it('shows a cancelled booking’s state instead of two dead buttons', () => {
    setup({ booking: bookingStartingIn(72 * HOUR, { status: 'cancelled' }) });
    expect(screen.getByText(L['manage.closed.cancelled'])).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: L['manage.change'] })).toBeNull();
    expect(screen.queryByRole('button', { name: L['manage.cancel'] })).toBeNull();
    expect(screen.getByRole('link', { name: L['manage.bookNew'] })).toBeInTheDocument();
  });

  it('hands a pending booking to the telephone', () => {
    setup({ booking: bookingStartingIn(72 * HOUR, { status: 'pending' }), phone: '22334455' });
    expect(screen.getByText(L['manage.closed.pending'])).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Ta kontakt på 22334455, så ordner vi det.' })
    ).toHaveAttribute('href', 'tel:22334455');
  });

  it('asks a family whether the whole visit is moving', async () => {
    const { onRequestSlots } = setup({
      booking: bookingStartingIn(72 * HOUR, { partySequenceId: 'party_1' }),
      reschedule: { slots: null },
    });
    fireEvent.click(screen.getByRole('button', { name: L['manage.change'] }));
    expect(
      screen.getByRole('heading', { name: 'Flytte hele besøket, eller bare Jonas?' })
    ).toBeInTheDocument();
    expect(onRequestSlots).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Bare Jonas' }));
    expect(onRequestSlots).toHaveBeenCalledTimes(1);
    expect(screen.getByText(L['manage.reschedule.loading'])).toBeInTheDocument();
  });

  it('links to the portal from the overview and after a cancellation', async () => {
    const first = setup();
    const link = screen.getByRole('link', { name: L['manage.portal'] });
    expect(link).toHaveAttribute('href', '/account');
    expect(link).not.toHaveAttribute('target');
    expect(link).not.toHaveAttribute('rel');
    first.unmount();

    setup();
    fireEvent.click(screen.getByRole('button', { name: L['manage.cancel'] }));
    fireEvent.click(screen.getByRole('button', { name: L['manage.cancel.confirm'] }));
    await screen.findByRole('link', { name: L['manage.cancelled.findNew'] });
    expect(screen.getByRole('link', { name: L['manage.portal'] })).toHaveAttribute(
      'href',
      '/account'
    );
  });

  it('draws no portal link without an href', () => {
    setup({ portalHref: null });
    expect(screen.queryByRole('link', { name: L['manage.portal'] })).toBeNull();
  });

  it('has no axe violations, on the overview and in the time step', async () => {
    const { container } = setup({ phone: '22 33 44 55', icsHref: 'data:text/calendar,x' });
    const rules = { rules: { 'color-contrast': { enabled: false } } };
    expect(await axe(container, rules)).toHaveNoViolations();
    fireEvent.click(screen.getByRole('button', { name: L['manage.change'] }));
    expect(await axe(container, rules)).toHaveNoViolations();
  });
});

describe('ManageScreen — override ladder', () => {
  it('shows a labels override', () => {
    setup({ labels: { ...manageLabelsNb, 'manage.heading': 'Bestillingen din' } });
    expect(screen.getByRole('heading', { level: 1, name: 'Bestillingen din' })).toBeInTheDocument();
  });

  it('lands classNames on their slots, and timeClassNames in the time step', () => {
    setup({ classNames: { card: 'card-x', root: 'root-x' }, timeClassNames: { chip: 'chip-x' } });
    expect(screen.getByText('Jonas – Barneklipp').parentElement).toHaveClass('card-x');
    expect(screen.getByRole('heading', { level: 1 }).parentElement).toHaveClass('root-x');
    fireEvent.click(screen.getByRole('button', { name: L['manage.change'] }));
    expect(screen.getByRole('button', { name: '12:00' })).toHaveClass('chip-x');
  });

  it('passes a TimeChip override into the time step', () => {
    setup({
      components: {
        TimeChip: (props) => (
          <span data-testid="wrapped">
            <DefaultTimeChip {...props} />
          </span>
        ),
      },
    });
    fireEvent.click(screen.getByRole('button', { name: L['manage.change'] }));
    // Two Thursday openings plus the current-hour marker.
    expect(screen.getAllByTestId('wrapped')).toHaveLength(3);
  });
});

/** The text nodes directly under `element`, in order. */
function textNodes(element: Element): string[] {
  return Array.from(element.childNodes)
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .map((node) => node.textContent ?? '');
}

describe('ManageScreen — text nodes', () => {
  it('renders string card lines and the reschedule lead as ONE text node each', () => {
    setup();
    expect(textNodes(screen.getByText('Jonas – Barneklipp'))).toEqual(['Jonas – Barneklipp']);
    const when = screen.getByText(/ hos Ada · /);
    expect(textNodes(when)).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: L['manage.change'] }));
    expect(textNodes(screen.getByText('Barneklipp hos Ada – velg ny tid'))).toEqual([
      'Barneklipp hos Ada – velg ny tid',
    ]);
  });

  it('renders array labels one text node per element', () => {
    setup({
      labels: {
        ...L,
        'manage.card.named': ['{name}', ' – ', '{service}'],
        'manage.card.whenWithStylist': ['{dateTime}', ' hos {stylist}', ' · {price}'],
        'manage.reschedule.leadWithStylist': ['{service}', ' hos {stylist}', ' – velg ny tid'],
      },
    });
    expect(textNodes(screen.getByText('Jonas – Barneklipp'))).toEqual([
      'Jonas',
      ' – ',
      'Barneklipp',
    ]);
    const when = screen.getByText(/ hos Ada · /);
    expect(textNodes(when).slice(1)).toEqual([' hos Ada', ` · 490${NBSP}kr`]);
    fireEvent.click(screen.getByRole('button', { name: L['manage.change'] }));
    expect(textNodes(screen.getByText('Barneklipp hos Ada – velg ny tid'))).toEqual([
      'Barneklipp',
      ' hos Ada',
      ' – velg ny tid',
    ]);
  });

  it('shows a cancel reason in its pieces and sends it as text', async () => {
    const { onCancel } = setup({
      labels: { ...L, 'manage.cancel.reason.illness': ['Syk', 'dom'] },
    });
    fireEvent.click(screen.getByRole('button', { name: L['manage.cancel'] }));
    const chip = screen.getByRole('button', { name: 'Sykdom' });
    expect(textNodes(chip)).toEqual(['Syk', 'dom']);
    fireEvent.click(chip);
    fireEvent.click(screen.getByRole('button', { name: L['manage.cancel.confirm'] }));
    await screen.findByRole('link', { name: L['manage.cancelled.findNew'] });
    expect(onCancel).toHaveBeenCalledWith('Sykdom');
  });
  describe('moving further', () => {
    /** The labels a site without the move-further keys has. */
    const withoutMoveLabels = () => {
      const labels = { ...manageLabelsNb };
      for (const key of MANAGE_SCREEN_MOVE_LABEL_KEYS) delete labels[key];
      return labels;
    };

    /** Monday 21 – Sunday 27 September, the week after the booking's. */
    const NEXT_WEEK = { fromTs: oslo(21, 0), toTs: oslo(28, 0) };
    const NEXT_WEEK_SLOTS: BookingSlotDto[] = [{ startTs: oslo(23, 10), resourceId: 'res-ada' }];

    it('pages a week at a time and says which week is on screen', () => {
      const onPrevious = vi.fn();
      const onNext = vi.fn();
      setup({
        reschedule: {
          slots: AVAILABILITY,
          week: { fromTs: oslo(14, 15), toTs: oslo(21, 0), onPrevious: null, onNext },
        },
      });
      fireEvent.click(screen.getByRole('button', { name: L['manage.change'] }));
      expect(screen.getByRole('button', { name: 'Forrige uke' })).toBeDisabled();
      expect(screen.getByText('man. 14. sep. – søn. 20. sep.')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Neste uke' }));
      expect(onNext).toHaveBeenCalledTimes(1);
      expect(onPrevious).not.toHaveBeenCalled();
    });

    it('leaves the booked hour off a week it is not in, so the strip opens on that week', () => {
      setup({
        reschedule: {
          slots: NEXT_WEEK_SLOTS,
          week: { ...NEXT_WEEK, onPrevious: vi.fn(), onNext: null },
        },
      });
      fireEvent.click(screen.getByRole('button', { name: L['manage.change'] }));
      expect(screen.getByRole('button', { name: 'Neste uke' })).toBeDisabled();
      expect(screen.getByRole('button', { name: /10:00/ })).toBeInTheDocument();
      expect(screen.queryByText(/Nåværende tid/)).toBeNull();
    });

    it('draws no week buttons for a site without the labels', () => {
      setup({
        labels: withoutMoveLabels(),
        reschedule: {
          slots: AVAILABILITY,
          week: { ...NEXT_WEEK, onPrevious: null, onNext: vi.fn() },
        },
      });
      fireEvent.click(screen.getByRole('button', { name: L['manage.change'] }));
      expect(screen.queryByRole('button', { name: 'Neste uke' })).toBeNull();
    });

    it('offers «anyone» beside the booked stylist, who is chosen first', () => {
      const onChange = vi.fn();
      setup({ stylistChoice: { anyone: false, onChange, stylistName: () => null } });
      fireEvent.click(screen.getByRole('button', { name: L['manage.change'] }));
      expect(screen.getByRole('group', { name: 'Frisør' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Ada' })).toHaveAttribute('aria-pressed', 'true');
      const anyone = screen.getByRole('button', { name: 'Hvem som helst' });
      expect(anyone).toHaveAttribute('aria-pressed', 'false');
      fireEvent.click(anyone);
      expect(onChange).toHaveBeenCalledWith(true);
      // Tapping the chip already chosen asks for nothing.
      fireEvent.click(screen.getByRole('button', { name: 'Ada' }));
      expect(onChange).toHaveBeenCalledTimes(1);
    });

    it('names the stylist the chosen slot is with when moving to anyone', async () => {
      setup({
        reschedule: {
          slots: [
            { startTs: oslo(17, 12), resourceId: 'res-bo' },
            { startTs: oslo(17, 16, 30), resourceId: 'res-ada' },
          ],
        },
        stylistChoice: {
          anyone: true,
          onChange: vi.fn(),
          stylistName: (id) => (id === 'res-bo' ? 'Bo (Demo)' : null),
        },
      });
      fireEvent.click(screen.getByRole('button', { name: L['manage.change'] }));
      expect(screen.getByText('Barneklipp – velg ny tid')).toBeInTheDocument();
      fireEvent.click(await screen.findByRole('button', { name: /12:00/ }));
      expect(screen.getByText(/til tor\. 17\. sep\. 12:00 hos Bo\?$/)).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: L['manage.move.pickAnother'] }));
      fireEvent.click(await screen.findByRole('button', { name: /16:30/ }));
      expect(screen.getByText(/til tor\. 17\. sep\. 16:30 hos Ada\?$/)).toBeInTheDocument();
    });

    it('names the stylist the slot is with, whatever the toggle says', async () => {
      // Every stylist's openings on screen while the toggle reads «booked
      // stylist» (a caller mid-reload, or one without the chips' labels).
      setup({
        reschedule: { slots: [{ startTs: oslo(17, 12), resourceId: 'res-bo' }] },
        stylistChoice: { anyone: false, onChange: vi.fn(), stylistName: () => 'Bo' },
      });
      fireEvent.click(screen.getByRole('button', { name: L['manage.change'] }));
      fireEvent.click(await screen.findByRole('button', { name: /12:00/ }));
      expect(screen.getByText(/til tor\. 17\. sep\. 12:00 hos Bo\?$/)).toBeInTheDocument();
      expect(screen.queryByText(/hos Ada\?$/)).toBeNull();
    });

    it('names nobody for a first-available slot with «anyone», or for an unknown stylist', async () => {
      setup({
        reschedule: {
          slots: [
            { startTs: oslo(17, 12), resourceId: null },
            { startTs: oslo(17, 14), resourceId: 'res-gone' },
          ],
        },
        stylistChoice: { anyone: true, onChange: vi.fn(), stylistName: () => null },
      });
      fireEvent.click(screen.getByRole('button', { name: L['manage.change'] }));
      fireEvent.click(await screen.findByRole('button', { name: /12:00/ }));
      expect(screen.getByText(/til tor\. 17\. sep\. 12:00\?$/)).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: L['manage.move.pickAnother'] }));
      fireEvent.click(await screen.findByRole('button', { name: /14:00/ }));
      expect(screen.getByText(/til tor\. 17\. sep\. 14:00\?$/)).toBeInTheDocument();
    });

    it('holds the old openings back after a stylist change until new ones arrive', async () => {
      // The caller's reload is asynchronous: the old «anyone» array stays in
      // the props after the visitor toggles back to the booked stylist.
      const anyoneSlots: BookingSlotDto[] = [{ startTs: oslo(17, 12), resourceId: 'res-bo' }];
      const onChange = vi.fn();
      const { rerenderWith } = setup({
        reschedule: { slots: anyoneSlots },
        stylistChoice: { anyone: true, onChange, stylistName: () => 'Bo' },
      });
      fireEvent.click(screen.getByRole('button', { name: L['manage.change'] }));
      expect(await screen.findByRole('button', { name: /12:00/ })).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Ada' }));
      expect(onChange).toHaveBeenCalledWith(false);
      expect(screen.queryByRole('button', { name: /12:00/ })).toBeNull();
      expect(screen.getByText(L['manage.reschedule.loading'])).toBeInTheDocument();

      rerenderWith({
        reschedule: { slots: [{ startTs: oslo(17, 16, 30), resourceId: 'res-ada' }] },
        stylistChoice: { anyone: false, onChange, stylistName: () => 'Bo' },
      });
      fireEvent.click(await screen.findByRole('button', { name: /16:30/ }));
      expect(screen.getByText(/16:30 hos Ada\?$/)).toBeInTheDocument();
    });

    it('holds the old week’s openings back after a page turn until new ones arrive', async () => {
      const onNext = vi.fn();
      const week = { fromTs: oslo(14, 15), toTs: oslo(21, 0), onPrevious: null, onNext };
      const { rerenderWith } = setup({ reschedule: { slots: AVAILABILITY, week } });
      fireEvent.click(screen.getByRole('button', { name: L['manage.change'] }));
      expect(await screen.findByRole('button', { name: /16:30/ })).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Neste uke' }));
      expect(onNext).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('button', { name: /16:30/ })).toBeNull();
      expect(screen.getByText(L['manage.reschedule.loading'])).toBeInTheDocument();
      // The week buttons stay, so the visitor can keep paging.
      expect(screen.getByRole('button', { name: 'Neste uke' })).toBeInTheDocument();

      rerenderWith({
        reschedule: {
          slots: NEXT_WEEK_SLOTS,
          week: { ...NEXT_WEEK, onPrevious: vi.fn(), onNext: null },
        },
      });
      expect(await screen.findByRole('button', { name: /10:00/ })).toBeInTheDocument();
    });

    it('shows the openings again at once when the visitor turns back before the reload lands', async () => {
      // A cached read: the caller keeps handing in the very same array for the
      // booked stylist, and the «anyone» answer never arrives in between.
      const adaSlots: BookingSlotDto[] = [{ startTs: oslo(17, 12), resourceId: 'res-ada' }];
      const onChange = vi.fn();
      const choice = (anyone: boolean) => ({ anyone, onChange, stylistName: () => null });
      const { rerenderWith, onRequestSlots } = setup({
        reschedule: { slots: adaSlots },
        stylistChoice: choice(false),
      });
      fireEvent.click(screen.getByRole('button', { name: L['manage.change'] }));
      expect(await screen.findByRole('button', { name: /12:00/ })).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Hvem som helst' }));
      rerenderWith({ reschedule: { slots: adaSlots }, stylistChoice: choice(true) });
      expect(screen.queryByRole('button', { name: /12:00/ })).toBeNull();
      expect(screen.getByText(L['manage.reschedule.loading'])).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Ada' }));
      rerenderWith({ reschedule: { slots: adaSlots }, stylistChoice: choice(false) });
      expect(screen.getByRole('button', { name: /12:00/ })).toBeInTheDocument();
      expect(onRequestSlots).not.toHaveBeenCalled();
    });

    it('shows a week again at once when the visitor pages back before the next one lands', async () => {
      const firstWeek = { fromTs: oslo(14, 15), toTs: oslo(21, 0) };
      const onNext = vi.fn();
      const onPrevious = vi.fn();
      const { rerenderWith } = setup({
        reschedule: { slots: AVAILABILITY, week: { ...firstWeek, onPrevious: null, onNext } },
      });
      fireEvent.click(screen.getByRole('button', { name: L['manage.change'] }));
      expect(await screen.findByRole('button', { name: /16:30/ })).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Neste uke' }));
      // The caller moved to the next week; its answer has not come yet, and
      // the cache still holds the first week's array.
      rerenderWith({
        reschedule: { slots: AVAILABILITY, week: { ...NEXT_WEEK, onPrevious, onNext: null } },
      });
      expect(screen.queryByRole('button', { name: /16:30/ })).toBeNull();

      fireEvent.click(screen.getByRole('button', { name: 'Forrige uke' }));
      expect(onPrevious).toHaveBeenCalledTimes(1);
      rerenderWith({
        reschedule: { slots: AVAILABILITY, week: { ...firstWeek, onPrevious: null, onNext } },
      });
      expect(screen.getByRole('button', { name: /16:30/ })).toBeInTheDocument();
    });

    it('names a day of an empty later week, not today', () => {
      setup({
        reschedule: { slots: [], week: { ...NEXT_WEEK, onPrevious: vi.fn(), onNext: null } },
        phone: null,
      });
      fireEvent.click(screen.getByRole('button', { name: L['manage.change'] }));
      // Monday 21 September, the week on screen — not Monday 14th, «today».
      // Named twice: the week's dates above, and the day the time step is on.
      expect(screen.getAllByText(/21\. sep/).length).toBeGreaterThanOrEqual(2);
      expect(screen.queryByText(/14\. sep/)).toBeNull();
      expect(screen.queryByText(/Nåværende tid/)).toBeNull();
    });

    it('offers no stylist choice when the pack names the chips but not their group', () => {
      const labels = { ...manageLabelsNb };
      delete labels['manage.stylist.legend'];
      setup({
        labels,
        stylistChoice: { anyone: false, onChange: vi.fn(), stylistName: () => null },
      });
      fireEvent.click(screen.getByRole('button', { name: L['manage.change'] }));
      expect(screen.queryByRole('button', { name: 'Hvem som helst' })).toBeNull();
      expect(screen.getByText('Barneklipp hos Ada – velg ny tid')).toBeInTheDocument();
    });

    it('does not promise a free online change for a multi-service visit', () => {
      // Even if the engine said the visit may move, it is moved by phone.
      setup({ booking: bookingStartingIn(51 * HOUR), multiServiceVisit: true });
      expect(screen.queryByText(/Gratis å endre fram til/)).toBeNull();
      expect(screen.getByText(/flere behandlinger/)).toBeInTheDocument();
    });

    it('asks a multi-service visit to ring instead of offering a move', () => {
      setup({
        booking: bookingStartingIn(72 * HOUR, { canReschedule: false }),
        multiServiceVisit: true,
        phone: '22 33 44 55',
      });
      expect(screen.queryByRole('button', { name: L['manage.change'] })).toBeNull();
      expect(
        screen.getByRole('link', {
          name: 'Denne timen har flere behandlinger – ring oss, så flytter vi den.',
        })
      ).toHaveAttribute('href', 'tel:22334455');
      // Not «under 24 hours left»: the window is open, the visit is the reason.
      expect(screen.queryByText(/Ring for å endre/)).toBeNull();
      expect(screen.queryByText(/Under 24 timer igjen/)).toBeNull();
      expect(screen.getByRole('button', { name: L['manage.cancel'] })).toBeInTheDocument();
    });

    it('keeps today’s sentences for a multi-service visit on a site without the label', () => {
      setup({
        labels: withoutMoveLabels(),
        booking: bookingStartingIn(72 * HOUR, { canReschedule: false }),
        multiServiceVisit: true,
        phone: null,
      });
      expect(screen.getByText(/Ring for å endre/)).toBeInTheDocument();
    });
  });
});
