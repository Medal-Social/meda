'use client';

/**
 * LinkedIn's swipeable document (a carousel posted as a PDF): one page at a
 * time, in the order the post sends them, with ‹ › to turn pages, a page
 * counter and the document's title under it. Pages are fitted on white inside
 * the first page's shape (clamped 1.91:1 … 4:5), as the publisher builds them.
 *
 * It also works outside a preview, such as in an editor: it paints with the
 * preview's `--pp-*` colours and falls back to the app's own outside one.
 */

import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { memo, useState } from 'react';
import { cn } from '../../lib/utils.js';
import { usePreviewConfig } from '../config.js';
import type { PreviewMediaItem } from '../types.js';

const MIN_RATIO = 4 / 5;
const MAX_RATIO = 1.91;

/** The page shape: the first photo's, clamped to what LinkedIn shows; 4:5 when unknown. */
function documentPageRatio(first: PreviewMediaItem | undefined): number {
  if (!first?.width || !first.height) return MIN_RATIO;
  return Math.min(MAX_RATIO, Math.max(MIN_RATIO, first.width / first.height));
}

export interface DocumentCarouselProps {
  pages: readonly PreviewMediaItem[];
  title: string;
  /** Edit mode: take the page on show out of the post. */
  onRemovePage?: (index: number) => void;
  className?: string;
}

export const DocumentCarousel = memo(function DocumentCarousel({
  pages,
  title,
  onRemovePage,
  className,
}: DocumentCarouselProps) {
  const { Image, texts } = usePreviewConfig();
  const words = texts.document;
  const [requested, setPage] = useState(0);
  if (pages.length === 0) return null;
  // A removed or reordered page never leaves the counter past the end.
  const page = Math.min(requested, pages.length - 1);
  const current = pages[page];
  const total = pages.length;
  const turnClass =
    'absolute top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white transition-opacity hover:bg-black/75 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring aria-disabled:pointer-events-none aria-disabled:opacity-0 aria-disabled:focus-visible:opacity-40';

  return (
    <section
      aria-roledescription={texts.carousel.role}
      aria-label={title}
      className={cn('overflow-hidden border-y border-[var(--pp-border,var(--border))]', className)}
      data-linkedin-document-carousel=""
    >
      <div
        className="relative w-full bg-white"
        style={{ aspectRatio: String(documentPageRatio(pages[0])) }}
      >
        <Image
          key={`${current.url}:${page}`}
          src={current.url}
          alt={current.alt ?? words.page(page + 1, total)}
          options={{ width: 1080, fit: 'scale-down', quality: 85 }}
          loading="lazy"
          decoding="async"
          draggable={false}
          className="absolute inset-0 h-full w-full object-contain"
        />
        <span
          className="absolute end-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[length:var(--text-caption,0.75rem)] leading-[1.4] font-medium text-white"
          aria-live="polite"
          data-document-page-counter=""
        >
          {words.counter(page + 1, total)}
        </span>
        <button
          type="button"
          onClick={() => setPage(Math.max(0, page - 1))}
          // Not `disabled`: that would drop the keyboard focus it has on the first page.
          aria-disabled={page === 0}
          aria-label={words.previous}
          className={cn(turnClass, 'start-2')}
        >
          <ChevronLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setPage(Math.min(total - 1, page + 1))}
          aria-disabled={page === total - 1}
          aria-label={words.next}
          className={cn(turnClass, 'end-2')}
        >
          <ChevronRight className="size-4 rtl:rotate-180" aria-hidden="true" />
        </button>
        {onRemovePage ? (
          <button
            type="button"
            onClick={() => onRemovePage(page)}
            aria-label={words.remove(page + 1, total)}
            className="absolute start-2 top-2 flex size-7 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/75 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        ) : null}
      </div>
      <div className="flex items-center justify-between gap-3 bg-[var(--pp-surface,var(--muted))] px-3 py-2">
        <p
          className="min-w-0 truncate text-[length:var(--text-subhead,0.8125rem)] leading-[1.4] font-semibold"
          data-document-title=""
        >
          {title}
        </p>
        <p className="shrink-0 text-[length:var(--text-caption,0.75rem)] leading-[1.4] text-[var(--pp-muted,var(--muted-foreground))]">
          {words.count(total)}
        </p>
      </div>
    </section>
  );
});
