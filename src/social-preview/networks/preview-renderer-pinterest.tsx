'use client';

/**
 * Pinterest: an image Pin in its 2:3 crop with Save, the link's site, the
 * Pin's title, the description and the board it is pinned to. Pinterest does
 * not fold the description (800 characters at most).
 */

import { MoreHorizontal, Share } from 'lucide-react';
import { memo } from 'react';
import { usePreviewConfig } from '../config.js';
import { previewAspect } from '../model/format.js';
import { leadMedia } from '../model/normalize.js';
import { displayHost } from '../model/rich-text.js';
import { Decorative, PreviewAvatar } from '../shared/identity.js';
import { MediaPlaceholder, PreviewMedia } from '../shared/media.js';
import { RichText } from '../shared/rich-text.js';
import { TextSlot } from '../shared/text-slot.js';
import type { PreviewRenderProps } from '../types.js';

function PinterestRenderer(props: PreviewRenderProps) {
  const { rules, texts } = usePreviewConfig();
  const { post, format } = props;
  const media = leadMedia(post);
  const aspect = previewAspect('pinterest', format, rules);
  return (
    <div className="p-3" data-pinterest-format={format}>
      <div className="relative overflow-hidden rounded-2xl">
        {media ? (
          <PreviewMedia item={media} aspect={aspect} />
        ) : (
          <MediaPlaceholder aspect={aspect} />
        )}
        <Decorative className="absolute end-3 top-3 rounded-full bg-(--pp-accent) px-4 py-2.5 text-sm font-semibold text-(--pp-on-accent)">
          {texts.pinterest.save}
        </Decorative>
      </div>
      <Decorative className="flex items-center gap-4 px-1 pt-3">
        <Share className="size-5" />
        <MoreHorizontal className="size-5" />
      </Decorative>
      {post.linkUrl ? (
        <p className="truncate px-1 pt-2 text-xs text-(--pp-muted)" data-pinterest-link="">
          {displayHost(post.linkUrl)}
        </p>
      ) : null}
      {post.title ? (
        <p dir="auto" className="px-1 pt-1 text-xl leading-tight font-semibold wrap-anywhere">
          {post.title}
        </p>
      ) : null}
      <TextSlot editor={props.editor} text={post.text} className="px-1 pt-2 text-sm">
        <p
          className="px-1 pt-2 text-sm break-words whitespace-pre-wrap"
          dir="auto"
          data-preview-text=""
        >
          <RichText text={post.text} />
        </p>
      </TextSlot>
      <div className="flex items-center gap-2 px-1 pt-3">
        <PreviewAvatar identity={post.identity} size="sm" />
        <span className="truncate text-sm font-semibold">{post.identity.name}</span>
      </div>
    </div>
  );
}

export default memo(PinterestRenderer);
