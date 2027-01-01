'use client';

/**
 * What the app around a preview brings: its language, its rules, and how it
 * loads a picture or plays a video. Everything has a default, so a preview
 * also works on its own.
 */

import { ImageOff } from 'lucide-react';
import { type ComponentType, createContext, type ReactNode, use, useMemo, useState } from 'react';
import { cn } from '../lib/utils.js';
import { DEFAULT_PREVIEW_FORMATTERS, type PreviewFormatters } from './formatters.js';
import { DEFAULT_PREVIEW_RULES, type PreviewRules } from './rules.js';
import {
  DEFAULT_SOCIAL_PREVIEW_TEXTS,
  mergeTexts,
  type SocialPreviewTextOverrides,
  type SocialPreviewTexts,
} from './texts.js';
import type { PreviewMediaItem } from './types.js';

/** A picture, with the size it is drawn at so an image service sends no more pixels than that. */
export interface PreviewImageProps {
  src: string;
  alt: string;
  options: {
    width: number;
    height?: number;
    fit: 'cover' | 'scale-down';
    quality: number;
  };
  className?: string;
  loading?: 'lazy';
  decoding?: 'async';
  draggable?: boolean;
}

/** A video that starts at once: the reader already pressed play on its poster. */
export interface PreviewVideoProps {
  src: string;
  poster?: string;
}

/** How wide media is drawn: across the feed, in a grid, or on a thumbnail. */
export type MediaSize = 'feed' | 'tile' | 'thumb';

export interface SocialPreviewConfig {
  /** BCP 47 tag for dates and numbers (default `en-US`). */
  locale?: string;
  texts?: SocialPreviewTextOverrides;
  formatters?: Partial<PreviewFormatters>;
  rules?: Partial<PreviewRules>;
  /** Draws every photo (default: a plain lazy `<img>`). */
  Image?: ComponentType<PreviewImageProps>;
  /** Plays a video once it is tapped (default: the browser's own player). Pass a lazy component. */
  Video?: ComponentType<PreviewVideoProps>;
  /** A still for a video (default: the item's `posterUrl`). */
  videoPoster?: (item: PreviewMediaItem, size: MediaSize) => string | null;
}

export interface ResolvedPreviewConfig {
  locale: string;
  texts: SocialPreviewTexts;
  formatters: PreviewFormatters;
  rules: PreviewRules;
  Image: ComponentType<PreviewImageProps>;
  Video: ComponentType<PreviewVideoProps>;
  videoPoster: (item: PreviewMediaItem, size: MediaSize) => string | null;
}

/** The browser's own picture, and a quiet frame instead of its broken-picture mark. */
function PlainImage({ options: _options, alt, src, className, ...props }: PreviewImageProps) {
  // The address that failed, so a new one gets its own attempt.
  const [failed, setFailed] = useState<string | null>(null);
  if (failed === src) {
    return (
      <span
        {...(alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': true })}
        className={cn(
          'flex aspect-video items-center justify-center bg-(--pp-frame,var(--muted)) text-(--pp-muted,var(--muted-foreground))',
          className
        )}
        data-preview-image-failed=""
      >
        <ImageOff className="size-6 max-w-1/2" aria-hidden="true" />
      </span>
    );
  }
  return (
    <img src={src} alt={alt} className={className} onError={() => setFailed(src)} {...props} />
  );
}

function PlainVideo({ src, poster }: PreviewVideoProps) {
  return (
    // biome-ignore lint/a11y/useMediaCaption: a preview has no caption file to offer
    <video src={src} poster={poster} controls autoPlay playsInline className="h-full w-full" />
  );
}

const DEFAULT_CONFIG: ResolvedPreviewConfig = {
  locale: 'en-US',
  texts: DEFAULT_SOCIAL_PREVIEW_TEXTS,
  formatters: DEFAULT_PREVIEW_FORMATTERS,
  rules: DEFAULT_PREVIEW_RULES,
  Image: PlainImage,
  Video: PlainVideo,
  videoPoster: (item) => item.posterUrl ?? null,
};

const PreviewConfigContext = createContext<ResolvedPreviewConfig>(DEFAULT_CONFIG);

/** The `config` of every preview below it. Keep the object stable: a new one redraws them all. */
export function SocialPreviewProvider({
  config,
  children,
}: {
  config: SocialPreviewConfig;
  children: ReactNode;
}) {
  const value = useMemo<ResolvedPreviewConfig>(
    () => ({
      locale: config.locale ?? DEFAULT_CONFIG.locale,
      texts: mergeTexts(config.texts),
      formatters: { ...DEFAULT_PREVIEW_FORMATTERS, ...config.formatters },
      rules: { ...DEFAULT_PREVIEW_RULES, ...config.rules },
      Image: config.Image ?? PlainImage,
      Video: config.Video ?? PlainVideo,
      videoPoster: config.videoPoster ?? DEFAULT_CONFIG.videoPoster,
    }),
    [config]
  );
  return <PreviewConfigContext value={value}>{children}</PreviewConfigContext>;
}

export function usePreviewConfig(): ResolvedPreviewConfig {
  return use(PreviewConfigContext);
}
