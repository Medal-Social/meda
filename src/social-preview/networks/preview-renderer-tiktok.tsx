'use client';

/**
 * TikTok: a video, or a photo post (swipeable photos with dots), full-bleed
 * 9:16 with the account, caption and sound over the media. The caption folds
 * after two lines behind «more».
 */

import { Bookmark, Heart, MessageCircle, Music, Share } from 'lucide-react';
import { memo } from 'react';
import { usePreviewConfig } from '../config.js';
import { previewAspect } from '../model/format.js';
import { Decorative, handleOf, PreviewAvatar } from '../shared/identity.js';
import { MediaPlaceholder, PreviewMedia } from '../shared/media.js';
import { SeeMoreText } from '../shared/see-more-text.js';
import { SnapCarousel } from '../shared/snap-carousel.js';
import { TextSlot } from '../shared/text-slot.js';
import type { PreviewRenderProps } from '../types.js';

function Media({ props }: { props: PreviewRenderProps }) {
  const { post, format } = props;
  const { rules } = usePreviewConfig();
  const aspect = previewAspect('tiktok', format, rules);
  if (post.media.length === 0) return <MediaPlaceholder aspect={aspect} />;
  if (format === 'photo' && post.media.length > 1) {
    return (
      <SnapCarousel
        count={post.media.length}
        dots="overlay"
        slideClassName="relative"
        renderSlide={(index) => <PreviewMedia item={post.media[index]} aspect={aspect} />}
      />
    );
  }
  return <PreviewMedia item={post.media[0]} aspect={aspect} />;
}

function TikTokRenderer(props: PreviewRenderProps) {
  const { texts } = usePreviewConfig();
  const { post } = props;
  const handle = handleOf(post.identity) ?? post.identity.name;
  return (
    <div className="relative" data-tiktok-format={props.format}>
      <Media props={props} />
      <Decorative className="absolute end-2 bottom-24 flex flex-col items-center gap-5">
        <PreviewAvatar identity={post.identity} size="md" className="ring-2 ring-(--pp-fg)" />
        <Heart className="size-7 fill-current" />
        <MessageCircle className="size-7 fill-current" />
        <Bookmark className="size-7 fill-current" />
        <Share className="size-7" />
      </Decorative>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 space-y-1.5 bg-gradient-to-t from-black/60 to-transparent p-3 pe-16 text-sm">
        <p className="font-semibold">
          <bdi>{handle}</bdi>
        </p>
        <TextSlot editor={props.editor} text={post.text} className="pointer-events-auto">
          <SeeMoreText network="tiktok" text={post.text} className="pointer-events-auto" />
        </TextSlot>
        <Decorative className="flex items-center gap-1.5 text-xs">
          <Music className="size-3 shrink-0" />
          <span className="truncate">{texts.tiktok.originalSound(post.identity.name)}</span>
        </Decorative>
      </div>
    </div>
  );
}

export default memo(TikTokRenderer);
