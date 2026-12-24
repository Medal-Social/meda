import { act, render, screen } from '@testing-library/react';
import { Sparkles } from 'lucide-react';
import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DayView } from '../../../src/calendar/day-view.js';
import { MonthView } from '../../../src/calendar/month-view.js';
import type { CalendarEvent } from '../../../src/calendar/types.js';
import { WeekView } from '../../../src/calendar/week-view.js';
import { PanelViewsProvider } from '../../../src/shell/panel-views-provider.js';
import { RightPanel } from '../../../src/shell/right-panel.js';
import { MedaShellProvider, useMedaShell } from '../../../src/shell/shell-provider.js';
import { LaneTimeline } from '../../../src/timeline/lane-timeline.js';
import { WorkflowCard } from '../../../src/workflow-builder/workflow-card.js';

// What a re-render must refresh even when every prop is unchanged. In src/
// these hold on their own; `pnpm test:dist` runs them against the compiled
// package, where a value the React Compiler cannot see change is cached.

const NOON = new Date(2026, 5, 10, 12, 30);
const DATE = new Date(2026, 5, 10);
const NO_EVENTS: CalendarEvent[] = [];
const NO_LANES: [] = [];

describe('the clock on a re-render with unchanged props', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOON);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const currentSlot = (root: HTMLElement) => {
    const slots = [...root.querySelectorAll('[data-slot="calendar-time-slot"]')];
    return slots.findIndex((slot) => slot.hasAttribute('data-current-hour'));
  };

  it('DayView moves the current-hour line', () => {
    const { container, rerender } = render(<DayView date={DATE} events={NO_EVENTS} />);
    expect(currentSlot(container)).toBe(12);
    vi.setSystemTime(new Date(2026, 5, 10, 13, 5));
    rerender(<DayView date={DATE} events={NO_EVENTS} />);
    expect(currentSlot(container)).toBe(13);
  });

  it('WeekView moves the current-hour line', () => {
    const { container, rerender } = render(<WeekView date={DATE} events={NO_EVENTS} />);
    const before = currentSlot(container);
    vi.setSystemTime(new Date(2026, 5, 10, 13, 5));
    rerender(<WeekView date={DATE} events={NO_EVENTS} />);
    expect(currentSlot(container)).toBe(before + 7);
  });

  it('MonthView moves «today» past midnight', () => {
    const today = (root: HTMLElement) =>
      [...root.querySelectorAll('[data-slot="calendar-day-cell"]')].findIndex((cell) =>
        cell.hasAttribute('data-today')
      );
    const { container, rerender } = render(<MonthView date={DATE} events={NO_EVENTS} />);
    const before = today(container);
    expect(before).toBeGreaterThanOrEqual(0);
    vi.setSystemTime(new Date(2026, 5, 11, 0, 5));
    rerender(<MonthView date={DATE} events={NO_EVENTS} />);
    expect(today(container)).toBe(before + 1);
  });

  it('LaneTimeline moves its window', () => {
    const { container, rerender } = render(<LaneTimeline lanes={NO_LANES} />);
    const before = container.textContent;
    vi.setSystemTime(new Date(2026, 5, 10, 14, 45));
    rerender(<LaneTimeline lanes={NO_LANES} />);
    expect(container.textContent).not.toBe(before);
  });

  it('WorkflowCard ages', () => {
    const workflow = { id: 'w', name: 'Flow', status: 'active' as const, createdAt: +NOON };
    const { rerender } = render(<WorkflowCard workflow={workflow} />);
    expect(screen.getByText('just now')).toBeInTheDocument();
    vi.setSystemTime(+NOON + 5 * 60_000);
    rerender(<WorkflowCard workflow={workflow} />);
    expect(screen.getByText('5m ago')).toBeInTheDocument();
  });
});

describe('PanelViewsProvider', () => {
  const workspace = { id: 'w', name: 'W', icon: null };
  const apps = [{ id: 'a', label: 'A', icon: Sparkles }];
  function OpenPanel() {
    const { setMode } = useMedaShell().panel;
    useEffect(() => setMode('panel'), [setMode]);
    return null;
  }
  const PANEL = <RightPanel />;

  it('shows what the latest render function returns, with the panel itself unchanged', () => {
    const tree = (count: number) => (
      <MedaShellProvider workspace={workspace} apps={apps}>
        <OpenPanel />
        <PanelViewsProvider
          views={[{ id: 'v', label: 'V', icon: Sparkles, render: () => <p>count {count}</p> }]}
          defaultView="v"
        >
          {null}
        </PanelViewsProvider>
        {PANEL}
      </MedaShellProvider>
    );
    const { rerender } = render(tree(1));
    expect(screen.getByText('count 1')).toBeInTheDocument();
    act(() => rerender(tree(2)));
    expect(screen.getByText('count 2')).toBeInTheDocument();
  });
});
