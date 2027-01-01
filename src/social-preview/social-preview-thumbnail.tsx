'use client';

/**
 * A post's lightweight stand-in: network, account, the first lines of text
 * and a small first photo. «All» shows one per channel and opens the full
 * `<SocialPreview>` only for the one tapped, so a post to five networks loads
 * one renderer, not five. No network renderer is imported here.
 */

import { memo, type ReactNode } from 'react';
import { cn } from '../lib/utils.js';
import { usePreviewConfig } from './config.js';
import { formatPreviewDate } from './model/date.js';
import { networkLabel } from './network-label.js';
import { preloadSocialPreview } from './registry.js';
import type { PreviewPost } from './types.js';

const THUMB = { width: 160, height: 160, fit: 'cover' as const, quality: 75 };

export const SocialPreviewThumbnail = memo(function SocialPreviewThumbnail({
  post,
  onOpen,
  now,
  icon,
  className,
}: {
  post: PreviewPost;
  onOpen: () => void;
  now: number;
  /** The network's logo. */
  icon?: ReactNode;
  className?: string;
}) {
  const config = usePreviewConfig();
  const { Image, texts, videoPoster } = config;
  const first = post.media[0];
  let still: string | null = first?.url ?? null;
  if (first?.kind === 'video') still = videoPoster(first, 'thumb');
  const network = post.networkName ?? networkLabel(post.network);
  return (
    <button
      type="button"
      onClick={onOpen}
      onPointerEnter={() => preloadSocialPreview(post.network)}
      onFocus={() => preloadSocialPreview(post.network)}
      aria-label={texts.thumbnail.open(network, post.identity.name)}
      className={cn(
        'flex w-full cursor-pointer gap-3 rounded-xl bg-card p-3 text-start shadow-[var(--card-shadow,0_1px_2px_rgb(0_0_0/0.08))] transition-colors hover:bg-accent/40',
        'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden',
        className
      )}
      data-post-preview-thumbnail={post.network}
    >
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
          {icon ? (
            <span aria-hidden="true" className="inline-flex size-3.5 shrink-0 [&>svg]:size-full">
              {icon}
            </span>
          ) : null}
          <span className="truncate font-medium text-foreground">{post.identity.name}</span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0">{formatPreviewDate(post.date, now, config)}</span>
        </div>
        <p dir="auto" className="line-clamp-3 text-sm break-words whitespace-pre-wrap">
          {post.text.trim() || (
            <span className="text-muted-foreground">{texts.thumbnail.noText}</span>
          )}
        </p>
      </div>
      {still ? (
        <Image
          src={still}
          alt=""
          options={THUMB}
          loading="lazy"
          decoding="async"
          className="size-16 shrink-0 rounded-lg object-cover"
        />
      ) : null}
    </button>
  );
});
