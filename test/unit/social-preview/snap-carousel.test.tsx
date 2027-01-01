import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  pickVisibleSlide,
  SnapCarousel,
} from '../../../src/social-preview/shared/snap-carousel.js';

describe('pickVisibleSlide', () => {
  it('picks the most visible slide past the half-way mark', () => {
    expect(
      pickVisibleSlide(
        new Map([
          [0, 0.2],
          [1, 0.8],
        ])
      )
    ).toBe(1);
  });

  it('returns null while no slide is more than half visible', () => {
    expect(
      pickVisibleSlide(
        new Map([
          [0, 0.5],
          [1, 0.5],
        ])
      )
    ).toBeNull();
  });
});

describe('SnapCarousel', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function renderCarousel(count = 3) {
    return render(
      <SnapCarousel
        count={count}
        renderSlide={(idx) => <span>slide body {idx + 1}</span>}
        slideClassName="aspect-square"
      />
    );
  }

  it('lays every slide out in one scroll-snap strip', () => {
    renderCarousel(3);
    const slides = screen.getAllByRole('group');
    expect(slides).toHaveLength(3);
    expect(slides[0].parentElement?.className).toContain('snap-x');
    expect(slides[0].parentElement?.className).toContain('snap-mandatory');
    expect(slides[2]).toHaveAccessibleName('Slide 3 of 3');
    expect(screen.getByText('slide body 3')).toBeInTheDocument();
  });

  it('labels the arrows previous / next and scrolls the strip one frame', () => {
    const scrollTo = vi.fn();
    Object.defineProperty(HTMLElement.prototype, 'scrollTo', {
      configurable: true,
      value: scrollTo,
    });
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get: () => 300,
    });

    renderCarousel(3);
    // First slide: "Previous" stays mounted (removing it dropped keyboard
    // focus) but is disabled.
    expect(screen.getByRole('button', { name: 'Previous' })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ left: 300 }));
    expect(screen.getByText('2/3')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ left: 0 }));

    fireEvent.click(screen.getByRole('button', { name: 'Go to slide 3' }));
    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ left: 600 }));
    expect(screen.getByRole('button', { name: 'Go to slide 3' })).toHaveAttribute(
      'aria-current',
      'true'
    );
    expect(screen.getByRole('button', { name: 'Next' })).toHaveAttribute('aria-disabled', 'true');
    // A disabled arrow does nothing.
    scrollTo.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('opens on initialIndex and reports index changes', () => {
    const onIndexChange = vi.fn();
    render(
      <SnapCarousel
        count={3}
        initialIndex={2}
        onIndexChange={onIndexChange}
        renderSlide={(idx) => <span>slide {idx + 1}</span>}
      />
    );
    expect(screen.getByText('3/3')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
  });

  it('pauses a playing video when its slide leaves the frame', () => {
    Object.defineProperty(HTMLMediaElement.prototype, 'paused', {
      configurable: true,
      get: () => false,
    });
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
    render(
      <SnapCarousel
        count={2}
        // biome-ignore lint/a11y/useMediaCaption: test fixture
        renderSlide={(idx) => <video data-testid={`video-${idx}`} />}
      />
    );
    pause.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(pause).toHaveBeenCalled();
    expect(pause.mock.contexts).toContain(screen.getByTestId('video-0'));
    expect(pause.mock.contexts).not.toContain(screen.getByTestId('video-1'));
  });

  it('shows the dots around the current slide when there are too many to fit', () => {
    renderCarousel(20);
    const names = () =>
      screen.getAllByRole('button', { name: /Go to slide/ }).map((dot) => dot.ariaLabel);
    expect(names()).toHaveLength(7);
    fireEvent.click(screen.getByRole('button', { name: 'Go to slide 7' }));
    expect(names()[0]).toBe('Go to slide 4');
    expect(screen.getByRole('button', { name: 'Go to slide 7' })).toHaveAttribute(
      'aria-current',
      'true'
    );
  });

  it('follows the keyboard after a press on the dot of the slide on show', () => {
    let report: (entries: unknown[]) => void = () => undefined;
    class Observer {
      constructor(callback: (entries: unknown[]) => void) {
        report = callback;
      }
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal('IntersectionObserver', Observer);
    renderCarousel(3);
    fireEvent.click(screen.getByRole('button', { name: 'Go to slide 1' }));
    const [, second] = screen.getAllByRole('group');
    act(() => report([{ target: second, intersectionRatio: 1 }]));
    expect(screen.getByText('2/3')).toBeInTheDocument();
    vi.unstubAllGlobals();
  });
});
