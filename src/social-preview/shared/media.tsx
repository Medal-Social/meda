'use client';

/**
 * Media inside a preview: photos asked for at the size they are drawn (the
 * app's `Image` turns that into a request to its image service), cropped to the
 * format's ratio from the network rules, and videos as a poster that only
 * loads a player when tapped.
 */

import { Play } from 'lucide-react';
import { type CSSProperties, memo, Suspense, use, useState } from 'react';
import { cn } from '../../lib/utils.js';
import { type MediaSize, usePreviewConfig } from '../config.js';
import { aspectCss } from '../model/format.js';
import type { AspectRatio } from '../rules.js';
import type { PreviewMediaItem } from '../types.js';
import { SlideOnShow } from './slide.js';

const WIDTH: Record<MediaSize, number> = { feed: 1080, tile: 540, thumb: 240 };

/**
 * A crop ratio; `natural` (the media's own shape); or `fill` (the parent
 * sizes the frame — a cell of a media grid).
 */
export type MediaAspect = AspectRatio | 'natural' | 'fill';

function ratioStyle(aspect: MediaAspect): CSSProperties | undefined {
  return typeof aspect === 'string' ? undefined : { aspectRatio: aspectCss(aspect) };
}

/**
 * What to ask an image service for: a crop only where the frame crops to that very
 * shape, or a photo would lose its sides twice.
 */
function imageOptions(aspect: MediaAspect, size: MediaSize, fit: 'cover' | 'contain') {
  const width = WIDTH[size];
  if (typeof aspect === 'string' || fit === 'contain')
    return { width, fit: 'scale-down' as const, quality: 85 };
  return {
    width,
    height: Math.round((width * aspect.height) / aspect.width),
    fit: 'cover' as const,
    quality: 85,
  };
}

export interface PreviewMediaProps {
  item: PreviewMediaItem;
  aspect: MediaAspect;
  /** With `fill`: the shape of the cell, so the photo is asked for in it. */
  cell?: AspectRatio;
  size?: MediaSize;
  /** `cover` fills the frame; `contain` letterboxes (a Story's photo or video). */
  fit?: 'cover' | 'contain';
  /** Cap for `natural` media, so a tall photo does not take the whole feed. */
  maxHeightClassName?: string;
  className?: string;
}

/** One photo or video, cropped to `aspect`. */
export const PreviewMedia = memo(function PreviewMedia({
  item,
  aspect,
  cell,
  size = 'feed',
  fit = 'cover',
  maxHeightClassName = 'max-h-[34rem]',
  className,
}: PreviewMediaProps) {
  const { Image } = usePreviewConfig();
  const natural = aspect === 'natural';
  // A photo of known size holds its place while it loads.
  const sized = natural && item.kind === 'image' && item.width && item.height;
  return (
    <div
      className={cn(
        'relative overflow-hidden bg-(--pp-surface)',
        aspect === 'fill' && 'h-full w-full',
        sized && maxHeightClassName,
        className
      )}
      style={sized ? { aspectRatio: `${item.width} / ${item.height}` } : ratioStyle(aspect)}
      data-preview-media={item.kind}
      data-aspect={typeof aspect === 'string' ? aspect : `${aspect.width}:${aspect.height}`}
    >
      {item.kind === 'video' ? (
        <PreviewVideo key={item.url} item={item} size={size} natural={natural} fit={fit} />
      ) : (
        <Image
          src={item.url}
          alt={item.alt ?? ''}
          options={imageOptions(cell ?? aspect, size, fit)}
          loading="lazy"
          decoding="async"
          className={cn(
            natural && !sized
              ? cn('h-auto w-full object-contain', maxHeightClassName)
              : 'absolute inset-0 h-full w-full',
            !natural && (fit === 'cover' ? 'object-cover' : 'object-contain'),
            sized && 'object-contain'
          )}
        />
      )}
    </div>
  );
});

/** Feeds show a video at its own shape between 4:5 portrait and 1.91:1 wide. */
const NATURAL_VIDEO_MIN = 4 / 5;
const NATURAL_VIDEO_MAX = 1.91;

/**
 * The box a video at its own shape is drawn in: its recorded size, clamped to
 * what a feed shows (a vertical video letterboxes at 4:5), or 16:9 when the
 * size is not known.
 */
function naturalVideoRatio(item: PreviewMediaItem): string {
  if (!item.width || !item.height) return '16 / 9';
  const ratio = Math.min(NATURAL_VIDEO_MAX, Math.max(NATURAL_VIDEO_MIN, item.width / item.height));
  return String(ratio);
}

const focusOnMount = (element: HTMLElement | null) => element?.focus({ preventScroll: true });

/** A video's poster with a play control; the player loads on tap. */
function PreviewVideo({
  item,
  size,
  natural,
  fit,
}: {
  item: PreviewMediaItem;
  size: MediaSize;
  natural: boolean;
  fit: 'cover' | 'contain';
}) {
  const { texts, Video, videoPoster } = usePreviewConfig();
  const onShow = use(SlideOnShow);
  const [playing, setPlaying] = useState(false);
  // Swiped away: the player goes, whichever kind the app passed, and its sound with it.
  if (playing && !onShow) setPlaying(false);
  // The address that failed: a cover chosen later is another one.
  const [failedPoster, setFailedPoster] = useState<string | null>(null);
  const rawPoster = videoPoster(item, size);
  const poster = rawPoster && failedPoster !== rawPoster ? rawPoster : null;
  const frame = natural ? 'relative w-full' : 'absolute inset-0';
  const frameStyle = natural ? { aspectRatio: naturalVideoRatio(item) } : undefined;

  if (playing) {
    return (
      // The play button is gone: focus moves to the player that took its place.
      <div
        ref={focusOnMount}
        tabIndex={-1}
        className={cn(frame, 'outline-hidden')}
        style={frameStyle}
      >
        <Suspense fallback={<div className="h-full w-full bg-(--pp-surface)" />}>
          <Video src={item.url} poster={poster ?? undefined} />
        </Suspense>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      className={cn(
        frame,
        'group/video block cursor-pointer focus-visible:ring-2 focus-visible:ring-(--pp-link) focus-visible:outline-hidden'
      )}
      style={frameStyle}
      aria-label={texts.playVideo}
    >
      {poster ? (
        <img
          src={poster}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailedPoster(rawPoster)}
          className={cn(
            'h-full w-full',
            natural || fit === 'contain' ? 'bg-black object-contain' : 'object-cover'
          )}
        />
      ) : (
        <span className="block h-full w-full bg-(--pp-frame)" />
      )}
      <span className="absolute inset-0 flex items-center justify-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-[scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-safe:pointer-fine:group-hover/video:scale-105">
          <Play className="ms-0.5 size-5 fill-current" aria-hidden="true" />
        </span>
      </span>
    </button>
  );
}

/** «Add a photo or video» in the frame a format would draw its media in. */
export function MediaPlaceholder({
  aspect,
  className,
}: {
  aspect: MediaAspect;
  className?: string;
}) {
  const { texts } = usePreviewConfig();
  return (
    <div
      className={cn(
        'flex items-center justify-center bg-(--pp-surface) px-4 text-center text-sm text-(--pp-muted)',
        typeof aspect === 'string' && 'aspect-video',
        className
      )}
      style={ratioStyle(aspect)}
      data-preview-media="placeholder"
    >
      {texts.emptyMedia}
    </div>
  );
}
