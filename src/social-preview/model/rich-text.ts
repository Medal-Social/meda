/**
 * Splits post text into the pieces a feed styles: links, #hashtags and
 * @mentions. Letters and digits of every script count (`\p{L}\p{N}_`), so
 * «#påske», «#ærlighet» and «@søstrene» are whole, not cut at the «å».
 * What counts as a link is the app's call (`rules.findLinks`).
 */

import { DEFAULT_PREVIEW_RULES, type PreviewRules } from '../rules.js';
import type { PreviewMentionRange } from '../types.js';

export type RichTextToken =
  | { type: 'text'; value: string }
  | { type: 'hashtag'; value: string }
  | { type: 'mention'; value: string }
  | { type: 'url'; value: string; href: string };

/**
 * A tag, after the text's start or a character that is not part of a word. That
 * character is matched, not looked back at: Safari before 16.4 cannot parse a
 * lookbehind, and would refuse the whole file.
 */
// A handle takes hyphens only as a domain name (Bluesky's «@fjord-flour.example.com»).
// Persian and some Indian languages join words with U+200C and U+200D.
const TAG =
  /(^|[^\p{L}\p{M}\p{N}_&/])([#＃][\p{L}\p{M}\p{N}_](?:[\p{L}\p{M}\p{N}_\u200c\u200d]*[\p{L}\p{M}\p{N}_])?|@[\p{L}\p{M}\p{N}_](?:[\p{L}\p{M}\p{N}_-]*[\p{L}\p{M}\p{N}_])?(?:\.[\p{L}\p{M}\p{N}_](?:[\p{L}\p{M}\p{N}_-]*[\p{L}\p{M}\p{N}_])?)+|@[\p{L}\p{M}\p{N}_](?:[\p{L}\p{M}\p{N}_.]*[\p{L}\p{M}\p{N}_])?)/gu;

interface Range {
  start: number;
  end: number;
  token: RichTextToken;
}

function hrefOf(url: string): string {
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

function overlaps(ranges: readonly Range[], start: number, end: number): boolean {
  return ranges.some((range) => start < range.end && end > range.start);
}

/**
 * `text` as tokens, in order. `mentions` are explicit tagged ranges (LinkedIn
 * people and pages) that win over anything found inside them.
 */
export function tokenizeRichText(
  text: string,
  mentions: readonly PreviewMentionRange[] = [],
  findLinks: PreviewRules['findLinks'] = DEFAULT_PREVIEW_RULES.findLinks
): RichTextToken[] {
  const ranges: Range[] = [];

  for (const mention of mentions) {
    // A fold can cut a tagged name: what is left of it is still a mention.
    const end = Math.min(mention.end, text.length);
    if (mention.start < 0 || end <= mention.start) continue;
    if (overlaps(ranges, mention.start, end)) continue;
    ranges.push({
      start: mention.start,
      end,
      token: { type: 'mention', value: text.slice(mention.start, end) },
    });
  }

  for (const url of findLinks(text)) {
    if (overlaps(ranges, url.start, url.end)) continue;
    const value = text.slice(url.start, url.end);
    ranges.push({
      start: url.start,
      end: url.end,
      token: { type: 'url', value, href: hrefOf(value) },
    });
  }

  for (const match of text.matchAll(TAG)) {
    const [, before = '', value = ''] = match;
    const start = (match.index ?? 0) + before.length;
    const end = start + value.length;
    // «#2024» alone is not a hashtag anywhere: a tag needs a letter or «_».
    if (!/[\p{L}_]/u.test(value.slice(1))) continue;
    if (overlaps(ranges, start, end)) continue;
    ranges.push({
      start,
      end,
      token: { type: value.startsWith('@') ? 'mention' : 'hashtag', value },
    });
  }

  ranges.sort((a, b) => a.start - b.start);

  const tokens: RichTextToken[] = [];
  let cursor = 0;
  for (const range of ranges) {
    if (range.start > cursor) tokens.push({ type: 'text', value: text.slice(cursor, range.start) });
    tokens.push(range.token);
    cursor = range.end;
  }
  if (cursor < text.length) tokens.push({ type: 'text', value: text.slice(cursor) });
  return tokens;
}

/**
 * A link as X prints it: no scheme, no «www.», and cut after 23 characters
 * with «…» (the link still counts 23 against the limit, whatever its length).
 */
export function shortDisplayUrl(url: string, max = 23): string {
  const bare = url.replace(/^https?:\/\//i, '').replace(/^www\./i, '');
  return bare.length > max ? `${bare.slice(0, max)}…` : bare;
}

/** The host of a URL without «www.», for link cards («example.com»). */
export function displayHost(url: string): string {
  try {
    return new URL(hrefOf(url)).hostname.replace(/^www\./i, '');
  } catch {
    return url;
  }
}
