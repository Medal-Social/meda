'use client';

/**
 * LinkedIn: text, one photo, several photos, a video, a document (an uploaded
 * PDF, or the photos as a swipeable carousel), a poll or a shared article. The
 * header is the page's name over the time and audience: LinkedIn puts a follower line there, never the handle. Text
 * folds after 210 characters or three lines behind «…more»; tagged people
 * and pages are highlighted from their stored ranges.
 */

import { FileText, Globe, MessageSquareText, Repeat2, Send, ThumbsUp } from 'lucide-react';
import { memo } from 'react';
import { usePreviewConfig } from '../config.js';
import { formatPreviewDate, pollTimeLeft } from '../model/date.js';
import { leadMedia } from '../model/normalize.js';
import { DocumentCarousel } from '../shared/document-carousel.js';
import { Decorative, PreviewAvatar } from '../shared/identity.js';
import { keyed } from '../shared/keyed.js';
import { LinkCard } from '../shared/link-card.js';
import { PreviewMedia } from '../shared/media.js';
import { MediaGrid } from '../shared/media-grid.js';
import { SeeMoreText } from '../shared/see-more-text.js';
import { TextSlot } from '../shared/text-slot.js';
import type { PreviewRenderProps } from '../types.js';

function Header({ props }: { props: PreviewRenderProps }) {
  const config = usePreviewConfig();
  const { post, now } = props;
  return (
    <div className="flex gap-2 px-4 pt-3">
      <PreviewAvatar identity={post.identity} size="lg" shape="square" />
      <div className="min-w-0 leading-tight">
        <p className="truncate text-sm font-semibold">{post.identity.name}</p>
        <p className="flex items-center gap-1 text-xs text-(--pp-muted)">
          <span>{formatPreviewDate(post.date, now, config)}</span>
          <span aria-hidden="true">•</span>
          <Globe className="size-3" aria-hidden="true" />
        </p>
      </div>
    </div>
  );
}

function Poll({ props }: { props: PreviewRenderProps }) {
  const config = usePreviewConfig();
  const poll = props.post.poll;
  if (!poll) return null;
  return (
    <div
      className="mx-4 mt-3 space-y-2 rounded-lg border border-(--pp-border) p-3"
      data-linkedin-poll=""
    >
      {keyed(poll.options, String).map(({ key, item: option }) => (
        <div
          key={key}
          className="rounded-full border border-(--pp-link) px-4 py-1.5 text-center text-sm font-semibold text-(--pp-link)"
        >
          {option}
        </div>
      ))}
      <p className="text-xs text-(--pp-muted)">
        {config.texts.poll.noVotes}
        {poll.durationMinutes ? ` • ${pollTimeLeft(poll.durationMinutes, config)}` : ''}
      </p>
    </div>
  );
}

function Document({ props }: { props: PreviewRenderProps }) {
  const { texts } = usePreviewConfig();
  const { post } = props;
  if (post.documentFromMedia && !post.hasDocument) {
    return (
      <DocumentCarousel
        pages={post.media}
        title={post.documentTitle?.trim() || texts.document.untitled}
        className="mt-3"
      />
    );
  }
  return (
    <div
      className="mt-3 flex aspect-[4/5] flex-col items-center justify-center gap-2 bg-(--pp-surface) text-(--pp-muted)"
      data-linkedin-document=""
    >
      <FileText className="size-10" aria-hidden="true" />
      <span className="px-4 text-center text-sm">
        {post.documentTitle?.trim() || texts.document.label}
      </span>
    </div>
  );
}

function Body({ props }: { props: PreviewRenderProps }) {
  const { post, format, link } = props;
  const film = leadMedia(post);
  switch (format) {
    case 'poll':
      return <Poll props={props} />;
    case 'document':
      return <Document props={props} />;
    case 'video':
      return film ? <PreviewMedia item={film} aspect="natural" className="mt-3" /> : null;
    case 'image':
    case 'multi_image':
      return <MediaGrid media={post.media} layout="feed" className="mt-3" />;
    case 'article':
      // Its address until the app has loaded the page's title and picture, or if it cannot.
      return (
        <LinkCard
          link={
            link ?? {
              url: post.articleUrl ?? '',
              title: null,
              description: null,
              image: null,
              siteName: null,
            }
          }
          variant="linkedin"
          className="mt-3"
        />
      );
    default:
      return link ? <LinkCard link={link} variant="linkedin" className="mt-3" /> : null;
  }
}

function LinkedInRenderer(props: PreviewRenderProps) {
  const { texts } = usePreviewConfig();
  const { post } = props;
  const actions = [
    { icon: ThumbsUp, label: texts.linkedin.like },
    { icon: MessageSquareText, label: texts.linkedin.comment },
    { icon: Repeat2, label: texts.linkedin.repost },
    { icon: Send, label: texts.linkedin.send },
  ];
  return (
    <div className="pb-1" data-linkedin-format={props.format}>
      <Header props={props} />
      <TextSlot
        editor={props.editor}
        text={post.text}
        post={post}
        className="px-4 pt-2 text-sm leading-5"
      >
        <SeeMoreText
          network="linkedin"
          text={post.text}
          mentions={post.mentions}
          className="px-4 pt-2 text-sm leading-5"
        />
      </TextSlot>
      <Body props={props} />
      {/* Its own container: in a narrow column (the New post sheet's 320px)
          the row shows icons only, so «Comment» never runs into Repost (B3). */}
      <div className="@container mx-4 mt-2 border-t border-(--pp-border) pt-1">
        <Decorative className="flex justify-between text-(--pp-muted)">
          {actions.map(({ icon: Icon, label }) => (
            <span key={label} className="flex items-center gap-1.5 px-2 py-2 text-sm font-semibold">
              <Icon className="size-5" />
              <span className="hidden @[22.5rem]:inline">{label}</span>
            </span>
          ))}
        </Decorative>
      </div>
    </div>
  );
}

export default memo(LinkedInRenderer);
