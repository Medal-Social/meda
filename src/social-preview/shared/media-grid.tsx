'use client';

/**
 * Several photos laid out the way a network lays them out:
 *
 * - `x`: X and Bluesky — one photo at its own shape; two to four share a
 *   16:9 box (side by side, one tall plus two, or two by two).
 * - `feed`: Facebook and LinkedIn — one at its own shape; two side by side;
 *   three or more as one wide photo over a row of squares, «+N» on the last.
 * - `chat`: Telegram, Discord, Slack, Teams, Google Chat — one at its own
 *   shape; more as a two-column grid of squares, «+N» on the fourth.
 */

import { memo } from 'react';
import { cn } from '../../lib/utils.js';
import { usePreviewConfig } from '../config.js';
import type { PreviewMediaItem } from '../types.js';
import { keyed } from './keyed.js';
import { PreviewMedia } from './media.js';

function mediaKey(item: PreviewMediaItem): string {
  return item.url;
}

export type MediaGridLayout = 'x' | 'feed' | 'chat';

const SQUARE = { width: 1, height: 1 };
/** X's 16:9 box in two columns: a cell of full height, and one of half. */
const TALL_CELL = { width: 8, height: 9 };
const WIDE_CELL = { width: 16, height: 9 };

function More({ count }: { count: number }) {
  const { formatters, locale } = usePreviewConfig();
  if (count <= 0) return null;
  return (
    <span
      className="absolute inset-0 flex items-center justify-center bg-black/45 text-2xl font-semibold text-white"
      dir="ltr"
      data-media-more={count}
    >
      +{formatters.number(count, locale)}
    </span>
  );
}

export const MediaGrid = memo(function MediaGrid({
  media,
  layout,
  className,
}: {
  media: readonly PreviewMediaItem[];
  layout: MediaGridLayout;
  className?: string;
}) {
  if (media.length === 0) return null;
  if (media.length === 1) {
    return (
      <PreviewMedia
        item={media[0]}
        aspect="natural"
        className={className}
        maxHeightClassName={layout === 'chat' ? 'max-h-80' : undefined}
      />
    );
  }

  if (layout === 'x') {
    const items = media.slice(0, 4);
    return (
      <div
        className={cn('grid aspect-video grid-cols-2 gap-0.5 overflow-hidden', className)}
        style={{ gridTemplateRows: items.length > 2 ? '1fr 1fr' : '1fr' }}
        data-media-grid="x"
        data-media-count={items.length}
      >
        {keyed(items, mediaKey).map(({ key, item, index }) => (
          <PreviewMedia
            key={key}
            item={item}
            aspect="fill"
            cell={items.length === 2 || (items.length === 3 && index === 0) ? TALL_CELL : WIDE_CELL}
            size="tile"
            className={cn('min-h-0', items.length === 3 && index === 0 && 'row-span-2')}
          />
        ))}
      </div>
    );
  }

  if (layout === 'chat') {
    const items = media.slice(0, 4);
    return (
      <div
        className={cn('grid grid-cols-2 gap-0.5 overflow-hidden', className)}
        data-media-grid="chat"
      >
        {keyed(items, mediaKey).map(({ key, item, index }) => (
          <div key={key} className="relative">
            <PreviewMedia item={item} aspect={SQUARE} size="tile" />
            {index === items.length - 1 ? <More count={media.length - items.length} /> : null}
          </div>
        ))}
      </div>
    );
  }

  if (media.length === 2) {
    return (
      <div className={cn('grid grid-cols-2 gap-0.5', className)} data-media-grid="feed">
        {keyed(media, mediaKey).map(({ key, item }) => (
          <PreviewMedia key={key} item={item} aspect={SQUARE} size="tile" />
        ))}
      </div>
    );
  }

  const [lead, ...rest] = media;
  const row = rest.slice(0, 3);
  return (
    <div className={cn('flex flex-col gap-0.5', className)} data-media-grid="feed">
      <PreviewMedia item={lead} aspect={{ width: 2, height: 1 }} />
      <div className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${row.length}, 1fr)` }}>
        {keyed(row, mediaKey).map(({ key, item, index }) => (
          <div key={key} className="relative">
            <PreviewMedia item={item} aspect={SQUARE} size="tile" />
            {index === row.length - 1 ? <More count={rest.length - row.length} /> : null}
          </div>
        ))}
      </div>
    </div>
  );
});
