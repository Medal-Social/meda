import type { PreviewNetworkId, PreviewPost } from '../types.js';

/**
 * A post as the networks take it: without blank lines around its text (a
 * leading one would leave only «… more» above the fold), with tagged ranges
 * moved along. A network this version does not know is shown as `generic`.
 */
export function normalizePost(
  post: PreviewPost,
  isKnown: (network: string) => network is PreviewNetworkId
): PreviewPost {
  const text = post.text.trim();
  const known = isKnown(post.network);
  const untidy = post.thread?.some((item) => item.text !== item.text.trim());
  if (known && !untidy && text === post.text) return post;
  const shift = post.text.length - post.text.trimStart().length;
  return {
    ...post,
    text,
    ...(untidy
      ? { thread: post.thread?.map((item) => ({ ...item, text: item.text.trim() })) }
      : {}),
    ...(known ? {} : { network: 'generic', networkName: post.networkName ?? post.network }),
    ...(shift && post.mentions
      ? {
          mentions: post.mentions.map(({ start, end }) => ({
            start: start - shift,
            end: end - shift,
          })),
        }
      : {}),
  };
}

/** Nothing to show yet: the owner has only picked the network. */
export function isEmptyPost(post: PreviewPost): boolean {
  return !(
    post.text.trim() ||
    post.media.length ||
    post.title ||
    post.poll ||
    post.thread?.length ||
    post.quoteUrl ||
    post.hasDocument ||
    post.articleUrl ||
    post.embeds?.length ||
    post.buttons?.length ||
    post.offer
  );
}

/** The video of a post, or its first item: a feed that shows one item of a mix shows the film. */
export function leadMedia(post: PreviewPost) {
  return post.media.find((item) => item.kind === 'video') ?? post.media[0];
}
