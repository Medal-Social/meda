'use client';

/**
 * Instagram: feed post, carousel, Reel and Story — the format the publisher
 * will send (`resolvePreviewFormat`), each in its own crop from the rules
 * (feed and carousel 4:5, Reel and Story 9:16). The caption folds after 125
 * characters or two lines behind «… more». A Story shows that same caption,
 * including @username — it is what publish sends, not a sticker.
 */

import { Bookmark, Heart, MessageCircle, MoreHorizontal, Music, Send } from 'lucide-react';
import { memo } from 'react';
import { usePreviewConfig } from '../config.js';
import { formatPreviewDate } from '../model/date.js';
import { previewAspect } from '../model/format.js';
import { Decorative, PreviewAvatar } from '../shared/identity.js';
import { MediaPlaceholder, PreviewMedia } from '../shared/media.js';
import { SeeMoreText } from '../shared/see-more-text.js';
import { SnapCarousel } from '../shared/snap-carousel.js';
import { TextSlot } from '../shared/text-slot.js';
import type { PreviewRenderProps } from '../types.js';

function handleOrName(props: PreviewRenderProps): string {
  return props.post.identity.handle || props.post.identity.name;
}

function Header({ props }: { props: PreviewRenderProps }) {
  const { post } = props;
  return (
    <div className="flex items-center gap-2.5 px-3 py-2.5">
      <PreviewAvatar identity={post.identity} size="sm" />
      <div className="min-w-0 flex-1 leading-tight">
        <p className="truncate text-sm font-semibold">{handleOrName(props)}</p>
        {post.location ? <p className="truncate text-xs">{post.location}</p> : null}
      </div>
      <Decorative>
        <MoreHorizontal className="size-5" />
      </Decorative>
    </div>
  );
}

function FeedMedia({ props }: { props: PreviewRenderProps }) {
  const { post, format } = props;
  const { rules } = usePreviewConfig();
  const aspect = previewAspect('instagram', format, rules);
  if (post.media.length === 0) return <MediaPlaceholder aspect={aspect} />;
  if (format === 'carousel' && post.media.length > 1) {
    return (
      <SnapCarousel
        count={post.media.length}
        tone="instagram"
        dots="overlay"
        slideClassName="relative"
        renderSlide={(index) => <PreviewMedia item={post.media[index]} aspect={aspect} />}
      />
    );
  }
  return <PreviewMedia item={post.media[0]} aspect={aspect} />;
}

function Feed(props: PreviewRenderProps) {
  const config = usePreviewConfig();
  const { post, now } = props;
  return (
    <div data-instagram-format={props.format}>
      <Header props={props} />
      <FeedMedia props={props} />
      <Decorative className="flex items-center gap-4 px-3 pt-2.5">
        <Heart className="size-6" />
        <MessageCircle className="size-6" />
        <Send className="size-6" />
        <Bookmark className="ms-auto size-6" />
      </Decorative>
      <div className="space-y-1 px-3 pt-2 pb-3 text-sm">
        {props.editor ??
          (post.text.trim() ? (
            <SeeMoreText
              network="instagram"
              text={post.text}
              prefix={<span className="me-1 font-semibold">{handleOrName(props)}</span>}
            />
          ) : null)}
        <p className="text-xs text-(--pp-muted)">{formatPreviewDate(post.date, now, config)}</p>
      </div>
    </div>
  );
}

/** Reel and Story: full-bleed 9:16 with the account over the video. */
function Vertical(props: PreviewRenderProps) {
  const config = usePreviewConfig();
  const { post, format, now } = props;
  const aspect = previewAspect('instagram', format, config.rules);
  const item = post.media[0];
  const isStory = format === 'story';
  return (
    <div className="relative" data-instagram-format={format}>
      {item ? (
        <PreviewMedia item={item} aspect={aspect} fit={isStory ? 'contain' : 'cover'} />
      ) : (
        <MediaPlaceholder aspect={aspect} />
      )}
      {isStory ? (
        <div className="pointer-events-none absolute inset-x-0 top-0 space-y-2 bg-gradient-to-b from-black/50 to-transparent p-3">
          <span aria-hidden="true" className="block h-0.5 rounded-full bg-(--pp-fg) opacity-80" />
          <div className="flex items-center gap-2">
            <PreviewAvatar identity={post.identity} size="sm" />
            <span className="truncate text-sm font-semibold">{handleOrName(props)}</span>
            <span className="text-sm text-(--pp-muted)">
              {formatPreviewDate(post.date, now, config)}
            </span>
          </div>
        </div>
      ) : null}
      {isStory && (props.editor || post.text.trim()) ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-3">
          {props.editor ? (
            <div className="pointer-events-auto text-sm">{props.editor}</div>
          ) : (
            <SeeMoreText
              network="instagram"
              text={post.text}
              lines={2}
              className="pointer-events-auto text-sm"
              overlay
            />
          )}
        </div>
      ) : null}
      {isStory ? null : (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 space-y-2 bg-gradient-to-t from-black/60 to-transparent p-3 pe-14">
          <div className="flex items-center gap-2">
            <PreviewAvatar identity={post.identity} size="sm" />
            <span className="truncate text-sm font-semibold">{handleOrName(props)}</span>
          </div>
          <TextSlot editor={props.editor} text={post.text} className="pointer-events-auto text-sm">
            <SeeMoreText
              network="instagram"
              text={post.text}
              lines={1}
              className="pointer-events-auto text-sm"
              overlay
            />
          </TextSlot>
          <Decorative className="flex items-center gap-1.5 text-xs">
            <Music className="size-3" />
            <span className="truncate">{handleOrName(props)}</span>
          </Decorative>
        </div>
      )}
      {isStory ? null : (
        <Decorative className="absolute end-3 bottom-16 flex flex-col items-center gap-5">
          <Heart className="size-6" />
          <MessageCircle className="size-6" />
          <Send className="size-6" />
        </Decorative>
      )}
    </div>
  );
}

function InstagramRenderer(props: PreviewRenderProps) {
  return props.format === 'reel' || props.format === 'story' ? (
    <Vertical {...props} />
  ) : (
    <Feed {...props} />
  );
}

export default memo(InstagramRenderer);
