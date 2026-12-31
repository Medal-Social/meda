'use client';

/**
 * Facebook Page post: text, a photo, an album or a video. Text folds after
 * five lines behind «See more»; a text-only post with a link unfurls
 * Facebook's link card.
 */

import { Globe, MessageCircle, MoreHorizontal, Share2, ThumbsUp } from 'lucide-react';
import { memo } from 'react';
import { usePreviewConfig } from '../config.js';
import { formatPreviewDate } from '../model/date.js';
import { Decorative, PreviewAvatar } from '../shared/identity.js';
import { LinkCard } from '../shared/link-card.js';
import { MediaGrid } from '../shared/media-grid.js';
import { SeeMoreText } from '../shared/see-more-text.js';
import { TextSlot } from '../shared/text-slot.js';
import type { PreviewRenderProps } from '../types.js';

function FacebookRenderer(props: PreviewRenderProps) {
  const config = usePreviewConfig();
  const { post, now, link } = props;
  const actions = [
    { icon: ThumbsUp, label: config.texts.facebook.like },
    { icon: MessageCircle, label: config.texts.facebook.comment },
    { icon: Share2, label: config.texts.facebook.share },
  ];
  return (
    <div data-facebook-format={props.format}>
      <div className="flex items-center gap-2 px-4 pt-3">
        <PreviewAvatar identity={post.identity} size="md" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[length:var(--text-body,0.9375rem)] leading-[1.4] font-semibold">
            {post.identity.name}
          </p>
          <p className="flex items-center gap-1 text-xs text-(--pp-muted)">
            <span>{formatPreviewDate(post.date, now, config)}</span>
            <span aria-hidden="true">·</span>
            <Globe className="size-3" aria-hidden="true" />
          </p>
        </div>
        <Decorative className="text-(--pp-muted)">
          <MoreHorizontal className="size-5" />
        </Decorative>
      </div>
      <TextSlot
        editor={props.editor}
        text={post.text}
        post={post}
        className="px-4 pt-2 text-[length:var(--text-body,0.9375rem)] leading-[1.4]"
      >
        <SeeMoreText
          network="facebook"
          text={post.text}
          className="px-4 pt-2 text-[length:var(--text-body,0.9375rem)] leading-[1.4]"
        />
      </TextSlot>
      {post.media.length > 0 ? (
        <MediaGrid media={post.media} layout="feed" className="mt-3" />
      ) : null}
      {post.media.length === 0 && link ? (
        <LinkCard link={link} variant="facebook" className="mt-3" />
      ) : null}
      <div className="@container mx-4 mt-2 border-t border-(--pp-border) py-1">
        <Decorative className="flex justify-around text-(--pp-muted)">
          {actions.map(({ icon: Icon, label }) => (
            <span key={label} className="flex items-center gap-1.5 py-1.5 text-sm font-semibold">
              <Icon className="size-[1.125rem]" />
              <span className="hidden @[17rem]:inline">{label}</span>
            </span>
          ))}
        </Decorative>
      </div>
    </div>
  );
}

export default memo(FacebookRenderer);
