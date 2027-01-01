'use client';

/**
 * X: a single post (text, up to four photos, a video or a GIF), a thread, a
 * poll, or a post quoting another. Text folds behind «Show more» past 280
 * (Premium long posts); links print shortened; a text-only post with a link
 * unfurls the large-image card.
 */

import { BarChart2, Bookmark, Heart, MessageCircle, Repeat2, Share } from 'lucide-react';
import { memo, type ReactNode } from 'react';
import { usePreviewConfig } from '../config.js';
import { formatPreviewDate, pollTimeLeft } from '../model/date.js';
import { displayHost } from '../model/rich-text.js';
import { Decorative, handleOf, PreviewAvatar } from '../shared/identity.js';
import { keyed } from '../shared/keyed.js';
import { LinkCard } from '../shared/link-card.js';
import { MediaGrid } from '../shared/media-grid.js';
import { SeeMoreText } from '../shared/see-more-text.js';
import { TextSlot } from '../shared/text-slot.js';
import type { PreviewMediaItem, PreviewRenderProps } from '../types.js';

function Actions() {
  return (
    <Decorative className="mt-3 flex max-w-md items-center justify-between text-(--pp-muted)">
      <MessageCircle className="size-[1.125rem]" />
      <Repeat2 className="size-[1.125rem]" />
      <Heart className="size-[1.125rem]" />
      <BarChart2 className="size-[1.125rem]" />
      <span className="flex gap-3">
        <Bookmark className="size-[1.125rem]" />
        <Share className="size-[1.125rem]" />
      </span>
    </Decorative>
  );
}

function Tweet({
  props,
  text,
  media,
  connected,
  attachment,
}: {
  props: PreviewRenderProps;
  text: string;
  media: readonly PreviewMediaItem[];
  /** Draw the thread line down to the next post. */
  connected?: boolean;
  /** A poll or a quoted post: X shows no link card beside one. */
  attachment?: ReactNode;
}) {
  const config = usePreviewConfig();
  const { post, now, link } = props;
  const handle = handleOf(post.identity);
  return (
    <div className="flex gap-3 px-4 pt-3" data-x-post="">
      <div className="flex flex-col items-center">
        <PreviewAvatar identity={post.identity} size="md" />
        {connected ? (
          <span className="mt-1 w-0.5 flex-1 bg-(--pp-border)" aria-hidden="true" />
        ) : null}
      </div>
      <div className="min-w-0 flex-1 pb-3">
        <p className="flex min-w-0 items-baseline gap-1 text-[length:var(--text-body,0.9375rem)] leading-5">
          <span className="truncate font-bold">{post.identity.name}</span>
          {handle ? <bdi className="truncate text-(--pp-muted)">{handle}</bdi> : null}
          <span className="shrink-0 text-(--pp-muted)">
            · {formatPreviewDate(post.date, now, config)}
          </span>
        </p>
        <TextSlot
          editor={props.editor}
          text={text}
          post={post}
          className="mt-0.5 text-[length:var(--text-body,0.9375rem)] leading-5"
        >
          <SeeMoreText
            network="twitter"
            text={text}
            links="short"
            className="mt-0.5 text-[length:var(--text-body,0.9375rem)] leading-5"
          />
        </TextSlot>
        {media.length > 0 ? (
          <MediaGrid
            media={media}
            layout="x"
            className="mt-3 rounded-2xl border border-(--pp-border)"
          />
        ) : null}
        {media.length === 0 && link && !attachment ? (
          <LinkCard link={link} variant="x" className="mt-3" />
        ) : null}
        {attachment}
        <Actions />
      </div>
    </div>
  );
}

function Poll({ props }: { props: PreviewRenderProps }) {
  const config = usePreviewConfig();
  const poll = props.post.poll;
  if (!poll) return null;
  return (
    <div className="mt-3 space-y-2" data-x-poll="">
      {keyed(poll.options, String).map(({ key, item: option }) => (
        <div
          key={key}
          className="rounded-full border border-(--pp-link) px-4 py-1.5 text-center text-[length:var(--text-body,0.9375rem)] leading-[1.4] font-bold text-(--pp-link)"
        >
          {option}
        </div>
      ))}
      <p className="text-sm text-(--pp-muted)">
        {config.texts.poll.noVotes}
        {poll.durationMinutes ? ` · ${pollTimeLeft(poll.durationMinutes, config)}` : ''}
      </p>
    </div>
  );
}

function Quote({ url }: { url: string }) {
  const { texts } = usePreviewConfig();
  return (
    <div className="mt-3 rounded-2xl border border-(--pp-border) px-3 py-2.5" data-x-quote="">
      <p className="text-xs text-(--pp-muted)">{texts.x.quoted}</p>
      <p className="truncate text-sm">{displayHost(url)}</p>
    </div>
  );
}

function XRenderer(props: PreviewRenderProps) {
  const { post } = props;
  // X takes a poll or a quote on the first post of a thread too.
  let attachment: ReactNode = null;
  if (post.poll) attachment = <Poll props={props} />;
  else if (post.quoteUrl) attachment = <Quote url={post.quoteUrl} />;
  if (post.thread?.length) {
    return (
      <div data-x-thread={post.thread.length + 1}>
        <Tweet
          props={props}
          text={post.text}
          media={post.media}
          attachment={attachment}
          connected
        />
        {post.thread.map((item, index) => (
          <Tweet
            // biome-ignore lint/suspicious/noArrayIndexKey: its place in the thread; keyed by its text it would start over on every keystroke
            key={index}
            props={{ ...props, link: null, editor: undefined }}
            text={item.text}
            media={item.media}
            connected={index < (post.thread?.length ?? 0) - 1}
          />
        ))}
      </div>
    );
  }
  return <Tweet props={props} text={post.text} media={post.media} attachment={attachment} />;
}

export default memo(XRenderer);
