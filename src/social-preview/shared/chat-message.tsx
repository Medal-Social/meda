'use client';

/**
 * A message in a chat app — the shared shape of the Telegram, Discord,
 * Slack, Teams and Google Chat previews: who sent it and when, the text,
 * photos in a two-column grid, the unfurled link and any network extras
 * (`children`: Telegram buttons, Discord embeds, a poll).
 *
 * - `flat`: Discord, Slack, Google Chat — avatar beside a plain message.
 * - `bubble`: Telegram, Teams — the message on a raised card.
 */

import type { ReactNode } from 'react';
import { cn } from '../../lib/utils.js';
import { usePreviewConfig } from '../config.js';
import { formatPreviewClock } from '../model/date.js';
import type { PreviewRenderProps } from '../types.js';
import { PreviewAvatar } from './identity.js';
import { LinkCard } from './link-card.js';
import { MediaGrid } from './media-grid.js';
import { RichText } from './rich-text.js';
import { TextSlot } from './text-slot.js';

export function ChatMessage({
  props,
  style,
  avatarShape = 'circle',
  time,
  children,
}: {
  props: PreviewRenderProps;
  style: 'flat' | 'bubble';
  avatarShape?: 'circle' | 'square';
  /** The sender line's time (default: the clock time of the post). */
  time?: string;
  children?: ReactNode;
}) {
  const config = usePreviewConfig();
  const { post, link, now } = props;
  const clock = time ?? formatPreviewClock(post.date, now, config);
  const body = (
    <>
      <TextSlot
        editor={props.editor}
        text={post.text}
        post={post}
        className="text-sm leading-relaxed"
      >
        <p
          className="text-sm leading-relaxed break-words whitespace-pre-wrap"
          dir="auto"
          data-preview-text=""
        >
          <RichText text={post.text} />
        </p>
      </TextSlot>
      {post.media.length > 0 ? (
        <MediaGrid media={post.media} layout="chat" className="mt-2 max-w-md rounded-lg" />
      ) : null}
      {link ? <LinkCard link={link} variant="chat" className="mt-2" /> : null}
      {children}
    </>
  );

  return (
    <div className="flex gap-3 px-4 py-3" data-chat-style={style}>
      <PreviewAvatar identity={post.identity} size="md" shape={avatarShape} />
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline gap-2">
          <span className="truncate text-sm font-semibold">{post.identity.name}</span>
          <span className="shrink-0 text-xs text-(--pp-muted)">{clock}</span>
        </p>
        {style === 'bubble' ? (
          <div
            className={cn(
              'mt-1 rounded-xl bg-(--pp-surface) px-3 py-2',
              // Photos, a link card and a text field fill the bubble, so they cannot give it a width.
              post.media.length > 0 || link || props.editor
                ? 'max-w-[29.5rem]'
                : 'inline-block max-w-full'
            )}
          >
            {body}
          </div>
        ) : (
          <div className="mt-0.5">{body}</div>
        )}
      </div>
    </div>
  );
}
