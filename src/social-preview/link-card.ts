/**
 * Which link of a post a network unfurls into a card. The app loads that
 * page's title and picture itself and hands them to `<SocialPreview link>`.
 */

import { isKnownNetwork } from './network-label.js';
import { firstUrl, httpUrl, type PreviewRules } from './rules.js';
import type { PreviewNetworkId, PreviewPost } from './types.js';

const SHOWS_CARDS: ReadonlySet<PreviewNetworkId> = new Set<PreviewNetworkId>([
  'twitter',
  'facebook',
  'linkedin',
  'bluesky',
  'threads',
  'telegram',
  'discord',
  'slack',
  'teams',
  'google_chat',
  'generic',
]);

/**
 * The URL `post` would unfurl, or null when its network shows no card for it.
 * `findLinks` is the app's own idea of a link (`rules.findLinks`), if it has one.
 */
export function linkCardUrl(
  post: PreviewPost,
  findLinks?: PreviewRules['findLinks']
): string | null {
  if (post.linkPreviewDisabled) return null;
  if (isKnownNetwork(post.network) && !SHOWS_CARDS.has(post.network)) return null;
  // An article is what the post shares, whatever is attached beside it.
  if (post.network === 'linkedin' && post.articleUrl) return httpUrl(post.articleUrl.trim());
  // Discord embeds a link beside its attachments; the rest unfurl text-only posts.
  if (post.media.length > 0 && post.network !== 'discord') return null;
  return firstUrl(post.text, findLinks);
}
