'use client';

/**
 * Substack: a post as the publication's page shows it — title, author and
 * date, the cover photo and the opening of the body.
 */

import { memo } from 'react';
import { usePreviewConfig } from '../config.js';
import { formatPreviewDate } from '../model/date.js';
import { PreviewAvatar } from '../shared/identity.js';
import { PreviewMedia } from '../shared/media.js';
import { TextSlot } from '../shared/text-slot.js';
import type { PreviewRenderProps } from '../types.js';

function SubstackRenderer(props: PreviewRenderProps) {
  const config = usePreviewConfig();
  const { post, now } = props;
  const title = post.title?.trim() || post.text.trim().split('\n')[0] || '';
  return (
    <div className="space-y-3 p-5" data-substack-format={props.format}>
      {title ? (
        <p dir="auto" className="line-clamp-3 text-2xl leading-tight font-bold wrap-anywhere">
          {title}
        </p>
      ) : null}
      <div className="flex items-center gap-2 text-xs text-(--pp-muted)">
        <PreviewAvatar identity={post.identity} size="xs" />
        <span className="truncate font-medium text-(--pp-fg)">{post.identity.name}</span>
        <span aria-hidden="true">·</span>
        <span className="shrink-0">{formatPreviewDate(post.date, now, config)}</span>
      </div>
      {post.media[0] ? (
        <PreviewMedia item={post.media[0]} aspect="natural" className="rounded" />
      ) : null}
      <TextSlot
        editor={props.editor}
        text={post.text}
        post={post}
        className="font-serif text-base leading-relaxed"
      >
        <p
          className="line-clamp-6 font-serif text-base leading-relaxed break-words whitespace-pre-wrap"
          dir="auto"
          data-preview-text=""
        >
          {post.text}
        </p>
      </TextSlot>
    </div>
  );
}

export default memo(SubstackRenderer);
