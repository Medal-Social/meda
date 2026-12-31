'use client';

/** Any other network: account, text, photos and the link card, in the app's own colours. */

import { memo } from 'react';
import { usePreviewConfig } from '../config.js';
import { formatPreviewDate } from '../model/date.js';
import { PreviewAvatar } from '../shared/identity.js';
import { LinkCard } from '../shared/link-card.js';
import { MediaGrid } from '../shared/media-grid.js';
import { RichText } from '../shared/rich-text.js';
import { TextSlot } from '../shared/text-slot.js';
import type { PreviewRenderProps } from '../types.js';

function GenericRenderer(props: PreviewRenderProps) {
  const config = usePreviewConfig();
  const { post, now, link } = props;
  return (
    <div className="space-y-3 p-4">
      <div className="flex items-center gap-3">
        <PreviewAvatar identity={post.identity} size="md" />
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-semibold">{post.identity.name}</p>
          <p className="truncate text-xs text-(--pp-muted)">
            {post.networkName ? `${post.networkName} · ` : null}
            {formatPreviewDate(post.date, now, config)}
          </p>
        </div>
      </div>
      <TextSlot editor={props.editor} text={post.text} post={post} className="text-sm">
        <p className="text-sm break-words whitespace-pre-wrap" dir="auto" data-preview-text="">
          <RichText text={post.text} />
        </p>
      </TextSlot>
      {post.media.length > 0 ? (
        <MediaGrid media={post.media} layout="feed" className="overflow-hidden rounded-lg" />
      ) : null}
      {post.media.length === 0 && link ? <LinkCard link={link} variant="bordered" /> : null}
    </div>
  );
}

export default memo(GenericRenderer);
