'use client';

/**
 * Snapchat: a Story, Saved Story or Spotlight snap — full-bleed 9:16 with
 * its text, where the destination keeps one, on Snapchat's translucent bar.
 */

import { memo } from 'react';
import { usePreviewConfig } from '../config.js';
import { previewAspect } from '../model/format.js';
import { splitGraphemes } from '../model/graphemes.js';
import { PreviewAvatar } from '../shared/identity.js';
import { MediaPlaceholder, PreviewMedia } from '../shared/media.js';
import { TextSlot } from '../shared/text-slot.js';
import type { SocialPreviewTexts } from '../texts.js';
import type { PreviewRenderProps } from '../types.js';

function destinationLabel(format: string, texts: SocialPreviewTexts): string {
  switch (format) {
    case 'spotlight':
      return texts.snapchat.spotlight;
    case 'saved_story':
      return texts.snapchat.savedStory;
    default:
      return texts.snapchat.story;
  }
}

/**
 * The text a Snap carries: a Story goes out without one, a Saved Story's title
 * is cut at 45 characters and a Spotlight's description at 160.
 */
const SNAP_TEXT_MAX: Record<string, number> = { saved_story: 45, spotlight: 160 };

function snapText(text: string, format: string): string {
  const max = SNAP_TEXT_MAX[format];
  if (max === undefined) return '';
  // The limit counts string length, but no emoji is cut in half.
  let kept = '';
  for (const character of splitGraphemes(text)) {
    if (kept.length + character.length > max) break;
    kept += character;
  }
  return kept.trim();
}

function SnapchatRenderer(props: PreviewRenderProps) {
  const { rules, texts } = usePreviewConfig();
  const { post, format } = props;
  const aspect = previewAspect('snapchat', format, rules);
  const text = snapText(post.text, format);
  return (
    <div className="relative" data-snapchat-format={format}>
      {post.media[0] ? (
        <PreviewMedia item={post.media[0]} aspect={aspect} />
      ) : (
        <MediaPlaceholder aspect={aspect} />
      )}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-2 bg-gradient-to-b from-black/50 to-transparent p-3">
        <PreviewAvatar identity={post.identity} size="sm" />
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-semibold">{post.identity.name}</p>
          <p className="text-xs text-(--pp-muted)">{destinationLabel(format, texts)}</p>
        </div>
      </div>
      <TextSlot
        editor={props.editor}
        text={text}
        className="absolute inset-x-0 top-[62%] max-h-32 overflow-y-auto overscroll-contain bg-black/60 px-3 py-1.5 text-center text-sm"
      >
        <p
          className="pointer-events-none absolute inset-x-0 top-[62%] bg-black/60 px-3 py-1.5 text-center text-sm"
          dir="auto"
          data-preview-text=""
        >
          {text}
        </p>
      </TextSlot>
    </div>
  );
}

export default memo(SnapchatRenderer);
