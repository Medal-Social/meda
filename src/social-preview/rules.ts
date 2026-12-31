/**
 * What a preview needs to know about a network: where its feed folds text,
 * which formats a post can go out as and how each is cropped, and what counts
 * as a link.
 *
 * An app that publishes posts already has such a table. It passes that one
 * (`<SocialPreviewProvider rules>`), so a preview never disagrees with what is
 * published. The defaults below are for an app without one, such as a website
 * showing sample posts: only what changes the look, no publishing limits.
 */

import type { PreviewNetworkId } from './types.js';

/** Width:height, e.g. `{ width: 4, height: 5 }`. */
export interface AspectRatio {
  width: number;
  height: number;
}

/** Where a feed cuts text; with both set, whichever comes first. */
export interface SeeMoreCutoff {
  chars?: number;
  lines?: number;
}

export interface PreviewNetworkFormat {
  id: string;
  /** `false`: the network has it but the app does not publish it, so it is never drawn. */
  honoured: boolean;
  aspect?: { defaultCrop: AspectRatio | 'natural' };
  videoSeconds?: { max: number };
}

export interface PreviewNetworkRules {
  text: {
    seeMore: SeeMoreCutoff | null;
    /** `x-weighted` measures with `weigh`; anything else counts characters. */
    counting?: string;
  };
  formats: readonly PreviewNetworkFormat[];
}

/** A link in a text, as string indices. */
export interface TextRange {
  start: number;
  end: number;
}

export interface PreviewRules {
  networks: Readonly<Partial<Record<PreviewNetworkId, PreviewNetworkRules>>>;
  /** How many photos LinkedIn takes as one swipeable document. */
  documentPages: { min: number; max: number };
  findLinks: (text: string) => readonly TextRange[];
  /** The weight of one character (never part of a link) on X. */
  weigh: (character: string) => number;
}

const ratio = (width: number, height: number): AspectRatio => ({ width, height });

function network(
  seeMore: SeeMoreCutoff | null,
  crops: Record<string, AspectRatio | 'natural'>,
  counting?: string
): PreviewNetworkRules {
  return {
    text: { seeMore, counting },
    formats: Object.entries(crops).map(([id, defaultCrop]) => ({
      id,
      honoured: true,
      aspect: { defaultCrop },
      // YouTube files a vertical video of up to three minutes under Shorts.
      ...(id === 'short' ? { videoSeconds: { max: 180 } } : {}),
    })),
  };
}

// Japanese, Chinese and Korean run on after a link without a space.
const LINK =
  /\b(?:https?:\/\/|www\.)[^\s\p{Extended_Pictographic}\p{Regional_Indicator}<>"`«»“”„’–—\u3000-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]+/giu;
const PUNCTUATION = new Set('.,;:!?)]}\'"’…،؛؟۔।');

const CLOSING: Readonly<Record<string, string>> = { '(': ')', '[': ']', '{': '}' };
const BRACKETS = new Set(Object.values(CLOSING));

/** A pasted link without the punctuation of the sentence around it. */
function trimLink(found: string): string {
  // «example.com's menu»: a host has no apostrophe. A path may: «/McDonald's».
  const link = /^(?:https?:\/\/)?[^/?#']+(?=')/i.exec(found)?.[0] ?? found;
  // Closing brackets without an opening one: «(see example.com/a)», not «/Rust_(language)».
  const unmatched = new Map<string, number>();
  for (const character of link) {
    const closing = CLOSING[character];
    if (closing) unmatched.set(closing, (unmatched.get(closing) ?? 0) - 1);
    else if (BRACKETS.has(character)) unmatched.set(character, (unmatched.get(character) ?? 0) + 1);
  }
  let end = link.length;
  while (end > 0) {
    const last = link.charAt(end - 1);
    if (!PUNCTUATION.has(last)) break;
    if (BRACKETS.has(last)) {
      const extra = unmatched.get(last) ?? 0;
      if (extra <= 0) break;
      unmatched.set(last, extra - 1);
    }
    end -= 1;
  }
  return link.slice(0, end);
}

function findLinks(text: string): TextRange[] {
  return Array.from(text.matchAll(LINK), (match) => ({
    start: match.index,
    end: match.index + trimLink(match[0]).length,
  }));
}

/** X counts Latin, Cyrillic, Arabic and general punctuation as one, all else as two. */
function weigh(character: string): number {
  // As X does: «å» typed as a letter and a ring is one character.
  const parts = Array.from(character.normalize('NFC'));
  if (
    parts.length > 1 &&
    /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(character)
  ) {
    return 2;
  }
  return parts.reduce((sum, part) => {
    const code = part.codePointAt(0) ?? 0;
    const light =
      code <= 4351 ||
      (code >= 8192 && code <= 8205) ||
      (code >= 8208 && code <= 8223) ||
      (code >= 8242 && code <= 8247);
    return sum + (light ? 1 : 2);
  }, 0);
}

export const DEFAULT_PREVIEW_RULES: PreviewRules = {
  networks: {
    twitter: network({ chars: 280 }, {}, 'x-weighted'),
    linkedin: network({ chars: 210, lines: 3 }, {}),
    facebook: network({ lines: 5 }, {}),
    instagram: network(
      { chars: 125, lines: 2 },
      { feed: ratio(4, 5), carousel: ratio(4, 5), reel: ratio(9, 16), story: ratio(9, 16) }
    ),
    tiktok: network({ lines: 2 }, { video: ratio(9, 16), photo: ratio(9, 16) }),
    youtube: network({ lines: 3 }, { video: ratio(16, 9), short: ratio(9, 16) }),
    pinterest: network(null, { image_pin: ratio(2, 3) }),
    bluesky: network(null, { video: 'natural' }),
    google_business: network(null, {
      update: ratio(4, 3),
      event: ratio(4, 3),
      offer: ratio(4, 3),
    }),
    snapchat: network(null, {
      story: ratio(9, 16),
      saved_story: ratio(9, 16),
      spotlight: ratio(9, 16),
    }),
  },
  documentPages: { min: 2, max: 20 },
  findLinks,
  weigh,
};

/** The first link of `text` as a whole address, or null: what a network unfurls. */
export function firstUrl(text: string, find: PreviewRules['findLinks'] = findLinks): string | null {
  const [first] = find(text);
  if (!first) return null;
  const link = text.slice(first.start, first.end);
  return httpUrl(/^https?:/i.test(link) ? link : `https://${link}`);
}

/** A whole http(s) address, normalised, or null. */
export function httpUrl(address: string): string | null {
  try {
    // Not `URL.canParse`: Safari 16 has no such function.
    const url = new URL(address);
    return /^https?:$/.test(url.protocol) ? url.toString() : null;
  } catch {
    return null;
  }
}
