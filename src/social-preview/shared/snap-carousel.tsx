'use client';

/**
 * SnapCarousel: photos and videos swiped sideways, in a preview or an editor.
 *
 * Every slide is laid out in one horizontal CSS scroll-snap strip, so a swipe
 * follows the finger (and a trackpad flick) natively instead of swapping a
 * single `<img src>` after a 50px touch delta. The active index is read back
 * with an IntersectionObserver rooted on the strip; the arrows and dots scroll
 * the strip to a slide, honouring reduced motion and right-to-left layouts.
 */

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '../../lib/utils.js';
import { usePreviewConfig } from '../config.js';
import { SlideOnShow } from './slide.js';

export interface SnapCarouselProps {
  /** Number of slides. */
  count: number;
  /** Content of one slide; it fills a `relative` frame sized by `slideClassName`. */
  renderSlide: (index: number) => ReactNode;
  /** Frame classes applied to every slide (aspect ratio, background, group). */
  slideClassName?: string;
  /** Extra props for a slide frame, e.g. comment-mode click handlers. */
  getSlideProps?: (index: number) => React.HTMLAttributes<HTMLDivElement>;
  /** `app`: themed chrome for the editor. `instagram`: white on the picture, as Instagram and TikTok draw it. */
  tone?: 'app' | 'instagram';
  /** Dots under the frame (editor) or over its bottom edge (preview). */
  dots?: 'below' | 'overlay';
  /** Moves the arrows, when something else is in their place. */
  arrowClassName?: string;
  /**
   * Slide to open on. The editor keeps the index across its edit and
   * view/comment carousels, so switching modes stays on the same slide.
   */
  initialIndex?: number;
  /** Called whenever the active slide changes. */
  onIndexChange?: (index: number) => void;
  className?: string;
}

/** The system asks for less motion, or the page does (`<html data-reduce-motion>`). */
function prefersReducedMotion(): boolean {
  if (document.documentElement.hasAttribute('data-reduce-motion')) return true;
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/** Slide index whose frame is the most visible, given intersection ratios. */
export function pickVisibleSlide(ratios: ReadonlyMap<number, number>): number | null {
  let best: number | null = null;
  let bestRatio = 0.5;
  for (const [index, ratio] of ratios) {
    if (ratio > bestRatio) {
      best = index;
      bestRatio = ratio;
    }
  }
  return best;
}

/** At most this many dots fit a phone; more slides show the ones around the current. */
const MAX_DOTS = 10;
const DOT_WINDOW = 7;

function dotIndices(count: number, index: number): number[] {
  const shown = count > MAX_DOTS ? DOT_WINDOW : count;
  const first = Math.min(Math.max(0, index - Math.floor(shown / 2)), count - shown);
  return Array.from({ length: shown }, (_, offset) => first + offset);
}

export function SnapCarousel({
  count,
  renderSlide,
  slideClassName,
  getSlideProps,
  tone = 'app',
  dots = 'below',
  arrowClassName,
  initialIndex = 0,
  onIndexChange,
  className,
}: SnapCarouselProps) {
  const words = usePreviewConfig().texts.carousel;
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [rawIndex, setRawIndex] = useState(initialIndex);
  const index = Math.min(rawIndex, Math.max(0, count - 1));
  // The slide a programmatic scroll is heading for. While it is set, the
  // observer ignores the slides the smooth scroll passes on the way, so the
  // index (and a second quick Next tap computed from it) never falls back.
  const pendingRef = useRef<number | null>(null);
  const onIndexChangeRef = useRef(onIndexChange);
  useLayoutEffect(() => {
    onIndexChangeRef.current = onIndexChange;
  });
  const setIndex = useCallback((next: number) => {
    setRawIndex(next);
    onIndexChangeRef.current?.(next);
  }, []);

  // Open on `initialIndex` without animating there.
  // biome-ignore lint/correctness/useExhaustiveDependencies: mount-only jump to the restored slide
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || index === 0 || typeof scroller.scrollTo !== 'function') return;
    const rtl = getComputedStyle(scroller).direction === 'rtl';
    scroller.scrollTo({ left: index * scroller.clientWidth * (rtl ? -1 : 1), behavior: 'auto' });
  }, []);

  // A slide that leaves the frame stops its video: every slide stays mounted
  // in the strip, so a started player would otherwise keep playing (and
  // sounding) out of view.
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    for (const slide of Array.from(scroller.children)) {
      if (Number((slide as HTMLElement).dataset.slideIndex) === index) continue;
      for (const video of Array.from(slide.querySelectorAll('video'))) {
        if (!video.paused) video.pause();
      }
    }
  }, [index]);

  // Track which slide is in view. `scrollsnapchange` would be the exact
  // signal, but it is Chromium-only; IntersectionObserver works in WebKit
  // (desktop shell, iPad) and WebView2 alike.
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || typeof IntersectionObserver === 'undefined' || count < 2) return;
    const ratios = new Map<number, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const slideIndex = Number((entry.target as HTMLElement).dataset.slideIndex);
          if (Number.isFinite(slideIndex)) ratios.set(slideIndex, entry.intersectionRatio);
        }
        const visible = pickVisibleSlide(ratios);
        if (visible === null) return;
        if (pendingRef.current !== null) {
          if (visible !== pendingRef.current) return;
          pendingRef.current = null;
        }
        setIndex(visible);
      },
      { root: scroller, threshold: [0.25, 0.5, 0.75, 1] }
    );
    for (const slide of Array.from(scroller.children)) observer.observe(slide);
    // A finger or wheel takes over from a programmatic scroll.
    const release = () => {
      pendingRef.current = null;
    };
    scroller.addEventListener('pointerdown', release, { passive: true });
    scroller.addEventListener('wheel', release, { passive: true });
    return () => {
      observer.disconnect();
      scroller.removeEventListener('pointerdown', release);
      scroller.removeEventListener('wheel', release);
    };
  }, [count, setIndex]);

  const scrollToSlide = useCallback(
    (target: number) => {
      const next = Math.min(Math.max(target, 0), count - 1);
      const scroller = scrollerRef.current;
      setIndex(next);
      if (!scroller || typeof scroller.scrollTo !== 'function') return;
      // Already there: nothing scrolls, so nothing would ever clear it.
      if (next !== index) pendingRef.current = next;
      // Slides are exactly one frame wide. In RTL the strip scrolls towards
      // negative offsets, so the direction flips with the writing direction.
      const rtl = getComputedStyle(scroller).direction === 'rtl';
      const left = next * scroller.clientWidth * (rtl ? -1 : 1);
      scroller.scrollTo({ left, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    },
    [count, index, setIndex]
  );

  // Arrows step from where a running scroll is going, not from where it is.
  const step = (delta: number) => scrollToSlide((pendingRef.current ?? index) + delta);

  const isInstagram = tone === 'instagram';
  const arrowClass = cn(
    'absolute top-1/2 z-10 inline-flex size-7 -translate-y-1/2 cursor-pointer touch-manipulation items-center justify-center rounded-full border border-transparent bg-clip-padding transition select-none active:scale-[0.98] pointer-coarse:min-h-11 pointer-coarse:min-w-11 [&_svg]:size-3.5',
    'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
    isInstagram
      ? 'bg-black/50 text-white hover:bg-black/70 hover:text-white dark:hover:bg-black/70'
      : 'bg-background/80 text-foreground shadow-sm ring-1 ring-border hover:bg-background dark:hover:bg-background'
  );

  const inactiveDot = isInstagram
    ? 'bg-white/60'
    : 'bg-muted-foreground/30 group-hover/dot:bg-muted-foreground/60';

  const dotRow = (
    <div
      className={cn(
        'flex justify-center',
        dots === 'overlay' ? 'pointer-events-none absolute inset-x-0 bottom-2 z-10' : 'py-1'
      )}
    >
      {dotIndices(count, index).map((idx) => (
        <button
          key={`dot-${idx}`}
          type="button"
          onClick={() => scrollToSlide(idx)}
          aria-label={words.goTo(idx + 1)}
          aria-current={idx === index ? 'true' : undefined}
          // A 6px dot in a 24px hit area; 32x44 on a coarse pointer (ten dots
          // still fit the frame).
          className="group/dot pointer-events-auto flex size-6 items-center justify-center rounded-full pointer-coarse:h-11 pointer-coarse:w-8"
        >
          <span
            aria-hidden="true"
            className={cn(
              'size-1.5 rounded-full transition-colors',
              idx === index ? 'bg-blue-500' : inactiveDot
            )}
          />
        </button>
      ))}
    </div>
  );

  return (
    <section
      aria-roledescription={words.role}
      aria-label={words.label}
      className={cn('relative', className)}
    >
      <div className="relative">
        <div
          ref={scrollerRef}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: a strip that scrolls has to take the arrow keys
          tabIndex={0}
          className="flex snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto overscroll-x-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring [&::-webkit-scrollbar]:hidden"
        >
          {Array.from({ length: count }, (_, idx) => (
            // biome-ignore lint/a11y/useSemanticElements: APG carousel slide pattern; a fieldset would imply a form group
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: slides are positional (media order)
              key={`slide-${idx}`}
              data-slide-index={idx}
              role="group"
              aria-roledescription={words.slideRole}
              aria-label={words.slide(idx + 1, count)}
              {...getSlideProps?.(idx)}
              className={cn('relative w-full shrink-0 snap-center snap-always', slideClassName)}
            >
              <SlideOnShow value={idx === index}>{renderSlide(idx)}</SlideOnShow>
            </div>
          ))}
        </div>

        {/* Both arrows stay mounted: removing the one that has focus at the
            first or last slide dropped keyboard focus to the page. At an end
            the arrow is aria-disabled (still focusable) and dimmed. */}
        {count > 1 && (
          <button
            type="button"
            aria-disabled={index <= 0}
            onClick={() => {
              if (index > 0) step(-1);
            }}
            aria-label={words.previous}
            className={cn(arrowClass, arrowClassName, 'start-2 aria-disabled:opacity-40')}
          >
            <ChevronLeft aria-hidden="true" className="rtl:rotate-180" />
          </button>
        )}
        {count > 1 && (
          <button
            type="button"
            aria-disabled={index >= count - 1}
            onClick={() => {
              if (index < count - 1) step(1);
            }}
            aria-label={words.next}
            className={cn(arrowClass, arrowClassName, 'end-2 aria-disabled:opacity-40')}
          >
            <ChevronRight aria-hidden="true" className="rtl:rotate-180" />
          </button>
        )}

        <span
          aria-live="polite"
          className="pointer-events-none absolute end-3 top-3 z-10 rounded-full bg-black/60 px-2.5 py-0.5 text-[length:var(--text-caption,0.75rem)] leading-[1.4] font-medium text-white"
        >
          {words.counter(index + 1, count)}
        </span>

        {dots === 'overlay' && dotRow}
      </div>
      {dots === 'below' && dotRow}
    </section>
  );
}
