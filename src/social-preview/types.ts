/**
 * One post as one network will show it. Limits, folds, formats and crops are
 * not here: those are the network's rules (`rules.ts`).
 */

import type { ReactNode } from 'react';

export type PreviewNetworkId =
  | 'twitter'
  | 'linkedin'
  | 'facebook'
  | 'instagram'
  | 'threads'
  | 'tiktok'
  | 'youtube'
  | 'pinterest'
  | 'bluesky'
  | 'google_business'
  | 'snapchat'
  | 'telegram'
  | 'discord'
  | 'slack'
  | 'teams'
  | 'google_chat'
  | 'substack'
  /** Any other network, in a neutral feed look. Name it with `post.networkName`. */
  | 'generic';

export type PreviewTheme = 'light' | 'dark';

/** A phone-width feed, or the network's desktop web layout. */
export type PreviewFrame = 'phone' | 'desktop';

/** The page, profile, board or channel the post goes out as. */
export interface PreviewIdentity {
  name: string;
  /** Bare handle (no «@»); absent when the destination has none. */
  handle?: string;
  avatarUrl?: string;
}

export interface PreviewMediaItem {
  url: string;
  kind: 'image' | 'video';
  alt?: string;
  /** A still for a video. */
  posterUrl?: string;
  /** Pixel size and length, when the asset knows them (a YouTube Short is vertical). */
  width?: number;
  height?: number;
  durationSeconds?: number;
}

/**
 * When the post reads as posted: «now» while drafting, the scheduled time
 * once scheduled, the publish time once out.
 */
export type PreviewDate = { kind: 'now' } | { kind: 'scheduled' | 'published'; at: number };

/** What a link unfurls into: its page's Open Graph data. */
export interface PreviewLink {
  url: string;
  title: string | null;
  description: string | null;
  image: string | null;
  siteName: string | null;
}

export interface PreviewPoll {
  /** Telegram polls carry their own question; elsewhere the text is the question. */
  question?: string;
  options: readonly string[];
  /** Minutes the poll stays open, when the network shows it. */
  durationMinutes?: number;
}

export interface PreviewThreadItem {
  text: string;
  media: readonly PreviewMediaItem[];
}

export interface PreviewEmbed {
  title?: string;
  description?: string;
  url?: string;
  /** `#rrggbb` accent bar. */
  color?: string;
  imageUrl?: string;
  author?: string;
  /** Named values; `inline` ones share a row. */
  fields?: ReadonlyArray<{ name: string; value: string; inline?: boolean }>;
  footer?: string;
}

/** A character range of `text` that is a tagged person or page. */
export interface PreviewMentionRange {
  start: number;
  end: number;
}

export interface PreviewPost {
  network: PreviewNetworkId;
  /** What to call a `generic` network. */
  networkName?: string;
  identity: PreviewIdentity;
  text: string;
  media: readonly PreviewMediaItem[];
  date: PreviewDate;
  /**
   * The format the owner picked, when the network lets them pick one
   * (Instagram post type, Snapchat destination, YouTube Short, Google
   * Business offer/event). Otherwise the format follows from the content.
   */
  format?: string;
  /** YouTube video title, Substack post title, Pin title, Google Business offer/event title. */
  title?: string;
  /** Pinterest: where the Pin links to. */
  linkUrl?: string;
  /** Google Business: the event or offer's dates (`YYYY-MM-DD`, optionally `THH:MM`). */
  dates?: { start: string; end: string };
  /** Google Business offer details. */
  offer?: { couponCode?: string; terms?: string };
  /** Google Business button (`BOOK`, `ORDER`, `SHOP`, `LEARN_MORE`, `SIGN_UP`, `CALL`). */
  callToAction?: string;
  poll?: PreviewPoll;
  /** Follow-up posts of an X / Threads / LinkedIn thread. */
  thread?: readonly PreviewThreadItem[];
  /** X: the post being quoted. */
  quoteUrl?: string;
  /** LinkedIn: a document (PDF carousel) is attached. */
  hasDocument?: boolean;
  /** LinkedIn: the photos go out as one swipeable document, in order. */
  documentFromMedia?: boolean;
  /** LinkedIn: the title on the document (the owner's, else the post's first line). */
  documentTitle?: string;
  /** LinkedIn: the article the post shares. */
  articleUrl?: string;
  /** Telegram inline keyboard. */
  buttons?: ReadonlyArray<ReadonlyArray<{ text: string; url: string }>>;
  /** Telegram: the message is pinned in the channel. */
  pinned?: boolean;
  /** Discord embeds. */
  embeds?: readonly PreviewEmbed[];
  /** Telegram «no link preview» / Discord «suppress embeds». */
  linkPreviewDisabled?: boolean;
  /** Instagram location tag. */
  location?: string;
  /** LinkedIn mentions, as ranges of `text`. */
  mentions?: readonly PreviewMentionRange[];
}

/** What a network renderer receives. */
export interface PreviewRenderProps {
  post: PreviewPost;
  /** The resolved format id (`resolvePreviewFormat`). */
  format: string;
  theme: PreviewTheme;
  frame: PreviewFrame;
  /** Link card data for the text's first link, or null. */
  link: PreviewLink | null;
  /** The instant «now» is measured against (stable per render pass). */
  now: number;
  /** Stands in the place of the post's text, for editing it in the preview. */
  editor?: ReactNode;
}
