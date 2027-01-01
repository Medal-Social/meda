'use client';

/**
 * Threads: text, a photo or video, a carousel (a strip that scrolls
 * sideways) or a thread of posts. Threads does not fold text (500
 * characters at most); a text-only post with a link shows its card.
 */

import { Heart, MessageCircle, MoreHorizontal, Repeat2, Send } from 'lucide-react';
import { memo, useEffect, useRef, useState } from 'react';
import { usePreviewConfig } from '../config.js';
import { formatPreviewDate } from '../model/date.js';
import { Decorative, PreviewAvatar } from '../shared/identity.js';
import { keyed } from '../shared/keyed.js';
import { LinkCard } from '../shared/link-card.js';
import { PreviewMedia } from '../shared/media.js';
import { RichText } from '../shared/rich-text.js';
import { SlideOnShow } from '../shared/slide.js';
import { TextSlot } from '../shared/text-slot.js';
import type { PreviewMediaItem, PreviewRenderProps } from '../types.js';

function Media({ media }: { media: readonly PreviewMediaItem[] }) {
  if (media.length === 0) return null;
  if (media.length === 1) {
    return (
      <PreviewMedia
        item={media[0]}
        aspect="natural"
        className="mt-2 rounded-lg"
        maxHeightClassName="max-h-96"
      />
    );
  }
  return <Strip media={media} />;
}

/** Less of a tile than this in view, and a video on it stops. */
const ON_SHOW = 0.25;

function Strip({ media }: { media: readonly PreviewMediaItem[] }) {
  const { texts } = usePreviewConfig();
  const strip = useRef<HTMLElement>(null);
  const [hidden, setHidden] = useState<ReadonlySet<number>>(new Set());
  const count = media.length;
  useEffect(() => {
    const root = strip.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const tiles = Array.from(root.children).slice(0, count);
    const observer = new IntersectionObserver(
      (entries) =>
        setHidden((before) => {
          const after = new Set(before);
          for (const { target, intersectionRatio } of entries) {
            if (intersectionRatio < ON_SHOW) after.add(tiles.indexOf(target));
            else after.delete(tiles.indexOf(target));
          }
          return after;
        }),
      { root, threshold: ON_SHOW }
    );
    for (const tile of tiles) observer.observe(tile);
    return () => observer.disconnect();
  }, [count]);
  return (
    <section
      ref={strip}
      aria-label={texts.carousel.label}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a strip that scrolls has to take the arrow keys
      tabIndex={0}
      className="mt-2 flex snap-x gap-1.5 overflow-x-auto focus-visible:outline-2 focus-visible:outline-(--pp-link)"
      data-threads-carousel={count}
    >
      {keyed(media, (item) => item.url).map(({ key, item, index }) => (
        <SlideOnShow key={key} value={!hidden.has(index)}>
          <PreviewMedia
            item={item}
            aspect={{ width: 3, height: 4 }}
            size="tile"
            className="w-40 shrink-0 snap-start rounded-lg"
          />
        </SlideOnShow>
      ))}
    </section>
  );
}

function Post({
  props,
  text,
  media,
  connected,
  showLink,
}: {
  props: PreviewRenderProps;
  text: string;
  media: readonly PreviewMediaItem[];
  connected: boolean;
  showLink: boolean;
}) {
  const config = usePreviewConfig();
  const { post, now, link } = props;
  return (
    <div className="flex gap-3 px-4 pt-3" data-threads-post="">
      <div className="flex flex-col items-center">
        <PreviewAvatar identity={post.identity} size="md" />
        {connected ? (
          <span className="mt-1 w-0.5 flex-1 bg-(--pp-border)" aria-hidden="true" />
        ) : null}
      </div>
      <div className="min-w-0 flex-1 pb-3">
        <p className="flex items-baseline gap-1.5 text-[length:var(--text-body,0.9375rem)] leading-[1.4]">
          <span className="truncate font-semibold">
            {post.identity.handle || post.identity.name}
          </span>
          <span className="shrink-0 text-(--pp-muted)">
            {formatPreviewDate(post.date, now, config)}
          </span>
          <Decorative className="ms-auto text-(--pp-muted)">
            <MoreHorizontal className="size-4" />
          </Decorative>
        </p>
        <TextSlot
          editor={props.editor}
          text={text}
          post={post}
          className="text-[length:var(--text-body,0.9375rem)] leading-[1.4]"
        >
          <p
            className="text-[length:var(--text-body,0.9375rem)] leading-[1.4] break-words whitespace-pre-wrap"
            dir="auto"
            data-preview-text=""
          >
            <RichText text={text} />
          </p>
        </TextSlot>
        <Media media={media} />
        {showLink && media.length === 0 && link ? (
          <LinkCard link={link} variant="bordered" className="mt-2" />
        ) : null}
        <Decorative className="mt-2.5 flex gap-4 text-(--pp-fg)">
          <Heart className="size-5" />
          <MessageCircle className="size-5" />
          <Repeat2 className="size-5" />
          <Send className="size-5" />
        </Decorative>
      </div>
    </div>
  );
}

function ThreadsRenderer(props: PreviewRenderProps) {
  const { post } = props;
  const thread = props.format === 'thread' ? (post.thread ?? []) : [];
  return (
    <div data-threads-format={props.format}>
      <Post
        props={props}
        text={post.text}
        media={post.media}
        connected={thread.length > 0}
        showLink
      />
      {thread.map((item, index) => (
        <Post
          // biome-ignore lint/suspicious/noArrayIndexKey: its place in the thread; keyed by its text it would start over on every keystroke
          key={index}
          props={{ ...props, editor: undefined }}
          text={item.text}
          media={item.media}
          connected={index < thread.length - 1}
          showLink={false}
        />
      ))}
    </div>
  );
}

export default memo(ThreadsRenderer);
