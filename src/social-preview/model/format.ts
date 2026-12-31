/**
 * Which of a network's formats a post is, and the crop that format draws its
 * media in. Both come from the rules, so a preview never shows a shape the app
 * does not publish.
 */

import { isKnownNetwork } from '../network-label.js';
import {
  type AspectRatio,
  DEFAULT_PREVIEW_RULES,
  type PreviewNetworkFormat,
  type PreviewRules,
} from '../rules.js';
import type { PreviewMediaItem, PreviewNetworkId, PreviewPost } from '../types.js';
import { leadMedia } from './normalize.js';

/** A format the rules list and the publisher honours today. */
function honoured(
  rules: PreviewRules,
  network: PreviewNetworkId,
  id: string
): PreviewNetworkFormat | null {
  const format = rules.networks[network]?.formats.find((candidate) => candidate.id === id);
  return format?.honoured ? format : null;
}

/** The first of `ids` that `network` honours, else the last one. */
function firstHonoured(rules: PreviewRules, network: PreviewNetworkId, ...ids: string[]): string {
  return ids.find((id) => honoured(rules, network, id)) ?? ids[ids.length - 1];
}

/**
 * YouTube files a vertical or square video within the Short length under Shorts. The
 * shape is known only when the media carries its size (a library asset).
 */
function isShortVideo(rules: PreviewRules, item: PreviewMediaItem | undefined): boolean {
  if (item?.kind !== 'video' || !item.width || !item.height) return false;
  if (item.height < item.width) return false;
  const short = honoured(rules, 'youtube', 'short');
  if (!short) return false;
  const max = short.videoSeconds?.max;
  return item.durationSeconds === undefined || max === undefined || item.durationSeconds <= max;
}

interface Shape {
  videos: number;
  images: number;
  total: number;
  /** The owner's pick, when the network honours it. */
  picked: string | null;
  hasThread: boolean;
  post: PreviewPost;
  rules: PreviewRules;
}

/** How each network decides its format. */
const RESOLVERS: Record<PreviewNetworkId, (shape: Shape) => string> = {
  // A Story only when picked; two or more items
  // are a carousel whatever was picked; a picked Reel or a leading video is a
  // Reel; anything else a feed post.
  instagram: ({ post, picked, total }) => {
    if (picked === 'story') return 'story';
    if (picked === 'carousel' || total >= 2) return 'carousel';
    if (picked === 'reel' || post.media[0]?.kind === 'video') return 'reel';
    return 'feed';
  },
  linkedin: ({ post, rules, videos, images }) => {
    if (post.poll) return 'poll';
    if (post.hasDocument) return 'document';
    if (post.articleUrl) return 'article';
    // Photos posted as one swipeable document: enough of them, and no video.
    if (
      post.documentFromMedia &&
      videos === 0 &&
      images >= rules.documentPages.min &&
      images <= rules.documentPages.max
    ) {
      return 'document';
    }
    if (videos > 0) return 'video';
    if (images > 1) return 'multi_image';
    return images === 1 ? 'image' : 'text';
  },
  twitter: ({ post, hasThread, videos, images }) => {
    if (post.poll) return 'poll';
    if (hasThread) return 'thread';
    if (post.quoteUrl) return 'quote';
    if (videos > 0) return 'video';
    return images > 0 ? 'images' : 'text';
  },
  facebook: ({ videos, images }) => {
    if (videos > 0) return 'video';
    if (images > 1) return 'album';
    return images === 1 ? 'photo' : 'text';
  },
  threads: ({ hasThread, total, videos, images }) => {
    if (hasThread) return 'thread';
    if (total > 1) return 'carousel';
    if (videos > 0) return 'video';
    return images > 0 ? 'image' : 'text';
  },
  tiktok: ({ videos, images }) => (videos === 0 && images > 0 ? 'photo' : 'video'),
  youtube: ({ post, rules, picked }) =>
    picked ?? (isShortVideo(rules, leadMedia(post)) ? 'short' : 'video'),
  pinterest: ({ rules, videos }) =>
    videos > 0 ? firstHonoured(rules, 'pinterest', 'video_pin', 'image_pin') : 'image_pin',
  google_business: ({ picked }) => picked ?? 'update',
  bluesky: ({ rules, videos, images }) => {
    if (videos > 0) return firstHonoured(rules, 'bluesky', 'video', 'images');
    return images > 0 ? 'images' : 'text';
  },
  snapchat: ({ picked }) => picked ?? 'story',
  telegram: ({ post, total }) => {
    if (post.poll) return 'poll';
    if (total > 1) return 'album';
    return total === 1 ? 'media' : 'text';
  },
  discord: ({ post, total }) => {
    if (post.embeds?.length) return 'embeds';
    return total > 0 ? 'attachments' : 'text';
  },
  slack: ({ total }) => (total > 0 ? 'images' : 'text'),
  teams: ({ total }) => (total > 0 ? 'images' : 'text'),
  google_chat: ({ total }) => (total > 0 ? 'images' : 'text'),
  substack: () => 'post',
  generic: () => 'post',
};

/**
 * The format `post` publishes as on its network.
 *
 * An owner's pick (`post.format`) wins when the network honours it; anything
 * else follows from the content the way the networks file it.
 * X has one preview-only shape, `quote`, for a post that quotes another.
 */
export function resolvePreviewFormat(
  post: PreviewPost,
  rules: PreviewRules = DEFAULT_PREVIEW_RULES
): string {
  const videos = post.media.filter((item) => item.kind === 'video').length;
  return RESOLVERS[isKnownNetwork(post.network) ? post.network : 'generic']({
    videos,
    images: post.media.length - videos,
    total: post.media.length,
    picked: post.format && honoured(rules, post.network, post.format) ? post.format : null,
    hasThread: (post.thread?.length ?? 0) > 0,
    post,
    rules,
  });
}

/**
 * The crop `format` draws its media in: a ratio, or `natural` when the
 * network shows media as it is. Preview-only formats borrow a real one.
 */
export function previewAspect(
  network: PreviewNetworkId,
  format: string,
  rules: PreviewRules = DEFAULT_PREVIEW_RULES
): AspectRatio | 'natural' {
  const id = network === 'twitter' && format === 'quote' ? 'text' : format;
  const found = rules.networks[network]?.formats.find((candidate) => candidate.id === id);
  return found?.aspect?.defaultCrop ?? 'natural';
}

/** CSS `aspect-ratio` for a ratio, e.g. `4 / 5`. */
export function aspectCss(ratio: AspectRatio): string {
  return `${ratio.width} / ${ratio.height}`;
}
