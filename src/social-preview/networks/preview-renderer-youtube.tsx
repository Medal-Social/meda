'use client';

/**
 * YouTube: a video (16:9 with title, channel and the description folded
 * after three lines behind «…more») or a Short (9:16, white on video). In
 * YouTube's own light or dark palette — never a white card on a dark app.
 */

import { MoreVertical, Share, ThumbsDown, ThumbsUp } from 'lucide-react';
import { memo } from 'react';
import { usePreviewConfig } from '../config.js';
import { formatPreviewDate } from '../model/date.js';
import { previewAspect } from '../model/format.js';
import { leadMedia } from '../model/normalize.js';
import { Decorative, PreviewAvatar } from '../shared/identity.js';
import { MediaPlaceholder, PreviewMedia } from '../shared/media.js';
import { SeeMoreText } from '../shared/see-more-text.js';
import { OVERLAY_EDITOR } from '../shared/text-slot.js';
import type { SocialPreviewTexts } from '../texts.js';
import type { PreviewRenderProps } from '../types.js';

/** The title YouTube shows: the one set for the video, else the text's first line. */
function titleOf(props: PreviewRenderProps, texts: SocialPreviewTexts): string {
  return (
    props.post.title?.trim() ||
    props.post.text.trim().split('\n')[0]?.trim() ||
    texts.youtube.untitled
  );
}

function Short(props: PreviewRenderProps) {
  const { rules, texts } = usePreviewConfig();
  const { post, format } = props;
  const media = leadMedia(post);
  const aspect = previewAspect('youtube', format, rules);
  return (
    <div className="relative" data-youtube-format="short">
      {media ? <PreviewMedia item={media} aspect={aspect} /> : <MediaPlaceholder aspect={aspect} />}
      <Decorative className="absolute end-3 bottom-24 flex flex-col items-center gap-5">
        <ThumbsUp className="size-6" />
        <ThumbsDown className="size-6" />
        <Share className="size-6" />
      </Decorative>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 space-y-2 bg-gradient-to-t from-black/60 to-transparent p-3 pe-14">
        <div className="flex items-center gap-2">
          <PreviewAvatar identity={post.identity} size="sm" />
          <span className="truncate text-sm font-semibold">{post.identity.name}</span>
          <Decorative className="rounded-full bg-(--pp-fg) px-3 py-1 text-xs font-semibold text-(--pp-bg)">
            {texts.youtube.subscribe}
          </Decorative>
        </div>
        {props.editor ? (
          <div className={OVERLAY_EDITOR}>{props.editor}</div>
        ) : (
          <p dir="auto" className="line-clamp-2 text-sm wrap-anywhere">
            {titleOf(props, texts)}
          </p>
        )}
      </div>
    </div>
  );
}

function Video(props: PreviewRenderProps) {
  const config = usePreviewConfig();
  const { rules, texts } = config;
  const { post, format, now, frame } = props;
  const media = leadMedia(post);
  const aspect = previewAspect('youtube', format, rules);
  return (
    <div className={frame === 'desktop' ? 'p-3' : undefined} data-youtube-format="video">
      {media ? (
        <PreviewMedia
          item={media}
          aspect={aspect}
          className={frame === 'desktop' ? 'rounded-xl' : undefined}
        />
      ) : (
        <MediaPlaceholder
          aspect={aspect}
          className={frame === 'desktop' ? 'rounded-xl' : undefined}
        />
      )}
      <div className={frame === 'desktop' ? 'pt-3' : 'px-3 pt-3'}>
        <p dir="auto" className="line-clamp-2 text-base leading-snug font-semibold wrap-anywhere">
          {titleOf(props, texts)}
        </p>
        <div className="mt-2 flex items-center gap-2">
          <PreviewAvatar identity={post.identity} size="md" />
          <p className="min-w-0 flex-1 truncate text-sm font-semibold">{post.identity.name}</p>
          <Decorative className="rounded-full bg-(--pp-accent) px-3.5 py-1.5 text-sm font-semibold text-(--pp-on-accent)">
            {texts.youtube.subscribe}
          </Decorative>
          <Decorative className="text-(--pp-muted)">
            <MoreVertical className="size-5" />
          </Decorative>
        </div>
        <div className="mt-3 mb-3 rounded-xl bg-(--pp-surface) p-3 text-sm">
          <p className="font-semibold">{formatPreviewDate(post.date, now, config)}</p>
          {props.editor ??
            (post.text.trim() ? <SeeMoreText network="youtube" text={post.text} /> : null)}
        </div>
      </div>
    </div>
  );
}

function YouTubeRenderer(props: PreviewRenderProps) {
  return props.format === 'short' ? <Short {...props} /> : <Video {...props} />;
}

export default memo(YouTubeRenderer);
