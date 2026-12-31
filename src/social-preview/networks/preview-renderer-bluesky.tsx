'use client';

/**
 * Bluesky: text (300 graphemes, never folded), up to four photos in X's
 * grid, and the external link card for a text-only post.
 */

import { Heart, MessageCircle, MoreHorizontal, Repeat2 } from 'lucide-react';
import { memo } from 'react';
import { usePreviewConfig } from '../config.js';
import { formatPreviewDate } from '../model/date.js';
import { Decorative, handleOf, PreviewAvatar } from '../shared/identity.js';
import { LinkCard } from '../shared/link-card.js';
import { MediaGrid } from '../shared/media-grid.js';
import { RichText } from '../shared/rich-text.js';
import { TextSlot } from '../shared/text-slot.js';
import type { PreviewRenderProps } from '../types.js';

function BlueskyRenderer(props: PreviewRenderProps) {
  const config = usePreviewConfig();
  const { post, now, link } = props;
  const handle = handleOf(post.identity);
  return (
    <div className="flex gap-3 px-4 py-3" data-bluesky-format={props.format}>
      <PreviewAvatar identity={post.identity} size="md" />
      <div className="min-w-0 flex-1">
        <p className="flex min-w-0 items-baseline gap-1 text-[length:var(--text-body,0.9375rem)] leading-[1.4]">
          <span className="truncate font-semibold">{post.identity.name}</span>
          {handle ? <bdi className="truncate text-(--pp-muted)">{handle}</bdi> : null}
          <span className="shrink-0 text-(--pp-muted)">
            · {formatPreviewDate(post.date, now, config)}
          </span>
        </p>
        <TextSlot
          editor={props.editor}
          text={post.text}
          post={post}
          className="text-[length:var(--text-body,0.9375rem)] leading-5"
        >
          <p
            className="text-[length:var(--text-body,0.9375rem)] leading-5 break-words whitespace-pre-wrap"
            dir="auto"
            data-preview-text=""
          >
            <RichText text={post.text} />
          </p>
        </TextSlot>
        {post.media.length > 0 ? (
          <MediaGrid
            media={post.media}
            layout="x"
            className="mt-2 rounded-xl border border-(--pp-border)"
          />
        ) : null}
        {post.media.length === 0 && link ? (
          <LinkCard link={link} variant="bordered" className="mt-2" />
        ) : null}
        <Decorative className="mt-2.5 flex max-w-xs justify-between text-(--pp-muted)">
          <MessageCircle className="size-[1.125rem]" />
          <Repeat2 className="size-[1.125rem]" />
          <Heart className="size-[1.125rem]" />
          <MoreHorizontal className="size-[1.125rem]" />
        </Decorative>
      </div>
    </div>
  );
}

export default memo(BlueskyRenderer);
