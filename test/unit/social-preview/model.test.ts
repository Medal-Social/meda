/** The preview's pure model: folds, formats, crops, tokens, dates and link cards. */

import { describe, expect, it } from 'vitest';
import { DEFAULT_PREVIEW_FORMATTERS } from '../../../src/social-preview/formatters.js';
import { linkCardUrl } from '../../../src/social-preview/link-card.js';
import { formatPreviewDate, pollTimeLeft } from '../../../src/social-preview/model/date.js';
import { previewAspect, resolvePreviewFormat } from '../../../src/social-preview/model/format.js';
import { shortDisplayUrl, tokenizeRichText } from '../../../src/social-preview/model/rich-text.js';
import { cutForSeeMore } from '../../../src/social-preview/model/truncate.js';
import { RENDERERS } from '../../../src/social-preview/registry.js';
import { DEFAULT_PREVIEW_RULES } from '../../../src/social-preview/rules.js';
import { DEFAULT_SOCIAL_PREVIEW_TEXTS } from '../../../src/social-preview/texts.js';
import { isOverlayFormat } from '../../../src/social-preview/theme.js';
import type {
  PreviewMediaItem,
  PreviewNetworkId,
  PreviewPost,
} from '../../../src/social-preview/types.js';

const photo = (n = 1): PreviewMediaItem => ({ url: `https://cdn.test/p${n}.jpg`, kind: 'image' });
const video: PreviewMediaItem = { url: 'https://stream.mux.com/abc123.m3u8', kind: 'video' };

const CONFIG = {
  locale: 'en-US',
  texts: DEFAULT_SOCIAL_PREVIEW_TEXTS,
  formatters: DEFAULT_PREVIEW_FORMATTERS,
};

function post(overrides: Partial<PreviewPost> = {}): PreviewPost {
  return {
    network: 'instagram',
    identity: { name: 'Acme Studios', handle: 'acmestudios' },
    text: 'Hello',
    media: [],
    date: { kind: 'now' },
    ...overrides,
  };
}

const seeMore = (network: PreviewNetworkId) =>
  DEFAULT_PREVIEW_RULES.networks[network]?.text.seeMore ?? null;

describe('cutForSeeMore', () => {
  it('folds Instagram after 125 characters, on a word boundary', () => {
    const text = `${'word '.repeat(40)}end`;
    const cut = cutForSeeMore(text, seeMore('instagram'));
    expect(cut.truncated).toBe(true);
    expect(cut.visible.length).toBeLessThanOrEqual(125);
    expect(cut.visible.length).toBeGreaterThan(105);
    expect(cut.visible.endsWith('word')).toBe(true);
  });

  it('folds Instagram at its second line break before 125 characters', () => {
    const cut = cutForSeeMore('one\ntwo\nthree', seeMore('instagram'));
    expect(cut).toEqual({ visible: 'one\ntwo', truncated: true });
  });

  it('folds LinkedIn after 210 characters or three lines', () => {
    expect(cutForSeeMore('a\nb\nc\nd', seeMore('linkedin'))).toEqual({
      visible: 'a\nb\nc',
      truncated: true,
    });
    const long = 'x'.repeat(300);
    expect(cutForSeeMore(long, seeMore('linkedin')).visible).toHaveLength(210);
  });

  it('folds X at 280 (Premium long posts) and never a short post', () => {
    expect(cutForSeeMore('x'.repeat(280), seeMore('twitter')).truncated).toBe(false);
    expect(cutForSeeMore('x'.repeat(281), seeMore('twitter')).visible).toHaveLength(280);
  });

  it('folds X by its weighted count: a link is 23, a CJK character 2', () => {
    const link = `https://example.com/${'a'.repeat(120)}`;
    // 120+ characters of link but 23 weighted, plus 200 letters: under 280.
    expect(
      cutForSeeMore(`${link} ${'b'.repeat(200)}`, { chars: 280 }, DEFAULT_PREVIEW_RULES).truncated
    ).toBe(false);
    // 141 Japanese characters weigh 282: X folds them.
    const japanese = cutForSeeMore('あ'.repeat(141), { chars: 280 }, DEFAULT_PREVIEW_RULES);
    expect(japanese.truncated).toBe(true);
    expect(japanese.visible).toBe('あ'.repeat(140));
    // A fold never splits a link.
    const tail = cutForSeeMore(`${'c'.repeat(270)} ${link}`, { chars: 280 }, DEFAULT_PREVIEW_RULES);
    expect(tail.visible).toBe('c'.repeat(270));
  });

  it('leaves Facebook to the visual five-line clamp (no character cut)', () => {
    expect(cutForSeeMore('x'.repeat(5000), seeMore('facebook')).truncated).toBe(false);
    expect(cutForSeeMore('1\n2\n3\n4\n5\n6', seeMore('facebook')).visible).toBe('1\n2\n3\n4\n5');
  });

  it('never folds a network without a cut-off', () => {
    for (const network of ['threads', 'bluesky', 'pinterest', 'telegram'] as const) {
      expect(cutForSeeMore('x\n'.repeat(50), seeMore(network)).truncated).toBe(false);
    }
  });

  it('never splits an emoji or a flag', () => {
    const text = `${'a'.repeat(124)}👨‍👩‍👧🇳🇴 tail`;
    const cut = cutForSeeMore(text, { chars: 125 });
    expect(cut.visible.endsWith('👨‍👩‍👧')).toBe(true);
  });
});

describe('resolvePreviewFormat', () => {
  it('picks Instagram feed, carousel, Reel and Story the way the publisher does', () => {
    expect(resolvePreviewFormat(post({ media: [photo()] }))).toBe('feed');
    expect(resolvePreviewFormat(post({ media: [photo(1), photo(2)] }))).toBe('carousel');
    expect(resolvePreviewFormat(post({ media: [video] }))).toBe('reel');
    expect(resolvePreviewFormat(post({ media: [photo()], format: 'story' }))).toBe('story');
  });

  it('lets content win over a picked feed post, as the publisher does', () => {
    expect(
      resolvePreviewFormat(post({ media: [photo(1), photo(2), photo(3)], format: 'feed' }))
    ).toBe('carousel');
    expect(resolvePreviewFormat(post({ media: [video], format: 'feed' }))).toBe('reel');
    expect(resolvePreviewFormat(post({ media: [video], format: 'story' }))).toBe('story');
  });

  it('files a vertical YouTube video within three minutes as a Short', () => {
    const vertical = { ...video, width: 1080, height: 1920, durationSeconds: 45 };
    expect(resolvePreviewFormat(post({ network: 'youtube', media: [vertical] }))).toBe('short');
    expect(
      resolvePreviewFormat(
        post({ network: 'youtube', media: [{ ...vertical, durationSeconds: 600 }] })
      )
    ).toBe('video');
    expect(
      resolvePreviewFormat(
        post({ network: 'youtube', media: [{ ...vertical, width: 1920, height: 1080 }] })
      )
    ).toBe('video');
  });

  it('ignores a format the app does not publish', () => {
    const reel = post({ media: [photo()], format: 'reel' });
    expect(resolvePreviewFormat(reel)).toBe('reel');
    const { instagram } = DEFAULT_PREVIEW_RULES.networks;
    const withoutReels = {
      ...DEFAULT_PREVIEW_RULES,
      networks: {
        instagram: {
          text: { seeMore: null },
          formats: (instagram?.formats ?? []).map((format) => ({
            ...format,
            honoured: format.id !== 'reel',
          })),
        },
      },
    };
    expect(resolvePreviewFormat(reel, withoutReels)).toBe('feed');
  });

  it('picks the LinkedIn and X shapes', () => {
    const li = (overrides: Partial<PreviewPost>) =>
      resolvePreviewFormat(post({ network: 'linkedin', ...overrides }));
    expect(li({})).toBe('text');
    expect(li({ media: [photo()] })).toBe('image');
    expect(li({ media: [photo(1), photo(2)] })).toBe('multi_image');
    expect(li({ media: [video] })).toBe('video');
    expect(li({ hasDocument: true })).toBe('document');
    expect(li({ poll: { options: ['a', 'b'] } })).toBe('poll');
    expect(li({ articleUrl: 'https://example.com' })).toBe('article');

    const x = (overrides: Partial<PreviewPost>) =>
      resolvePreviewFormat(post({ network: 'twitter', ...overrides }));
    expect(x({})).toBe('text');
    expect(x({ thread: [{ text: 'two', media: [] }] })).toBe('thread');
    expect(x({ poll: { options: ['a', 'b'] } })).toBe('poll');
    expect(x({ quoteUrl: 'https://x.com/a/status/1' })).toBe('quote');
  });

  it('gives TikTok its photo mode and YouTube its Short', () => {
    expect(resolvePreviewFormat(post({ network: 'tiktok', media: [photo()] }))).toBe('photo');
    expect(resolvePreviewFormat(post({ network: 'tiktok', media: [video] }))).toBe('video');
    expect(
      resolvePreviewFormat(post({ network: 'youtube', media: [video], format: 'short' }))
    ).toBe('short');
  });

  it('resolves a format for every network', () => {
    for (const network of Object.keys(RENDERERS) as PreviewNetworkId[]) {
      expect(typeof resolvePreviewFormat(post({ network }))).toBe('string');
    }
  });
});

describe('previewAspect', () => {
  it('crops each format to the ratio the rules give it', () => {
    expect(previewAspect('instagram', 'feed')).toEqual({ width: 4, height: 5 });
    expect(previewAspect('instagram', 'carousel')).toEqual({ width: 4, height: 5 });
    expect(previewAspect('instagram', 'reel')).toEqual({ width: 9, height: 16 });
    expect(previewAspect('instagram', 'story')).toEqual({ width: 9, height: 16 });
    expect(previewAspect('tiktok', 'video')).toEqual({ width: 9, height: 16 });
    expect(previewAspect('youtube', 'video')).toEqual({ width: 16, height: 9 });
    expect(previewAspect('youtube', 'short')).toEqual({ width: 9, height: 16 });
    expect(previewAspect('pinterest', 'image_pin')).toEqual({ width: 2, height: 3 });
    expect(previewAspect('google_business', 'update')).toEqual({ width: 4, height: 3 });
    expect(previewAspect('snapchat', 'spotlight')).toEqual({ width: 9, height: 16 });
  });

  it('shows LinkedIn, Facebook and X media at their own shape', () => {
    expect(previewAspect('linkedin', 'image')).toBe('natural');
    expect(previewAspect('facebook', 'photo')).toBe('natural');
    expect(previewAspect('twitter', 'images')).toBe('natural');
    expect(previewAspect('twitter', 'quote')).toBe('natural');
  });

  it('paints vertical video white on black in both themes', () => {
    expect(isOverlayFormat('instagram', 'reel')).toBe(true);
    expect(isOverlayFormat('instagram', 'feed')).toBe(false);
    expect(isOverlayFormat('youtube', 'short')).toBe(true);
    expect(isOverlayFormat('youtube', 'video')).toBe(false);
    expect(isOverlayFormat('tiktok', 'photo')).toBe(true);
  });
});

describe('tokenizeRichText', () => {
  it('keeps Norwegian and other scripts inside a hashtag or mention', () => {
    const tokens = tokenizeRichText('God #påske og #ærlighet fra @søstrene_å! #مرحبا');
    expect(tokens.filter((token) => token.type === 'hashtag').map((token) => token.value)).toEqual([
      '#påske',
      '#ærlighet',
      '#مرحبا',
    ]);
    expect(tokens.filter((token) => token.type === 'mention').map((token) => token.value)).toEqual([
      '@søstrene_å',
    ]);
  });

  it('finds links (with a scheme or «www.») and leaves e-mail and numbers alone', () => {
    const tokens = tokenizeRichText(
      'Les www.example.com/blog og https://example.com/a?b=1. ola@x.no #2024'
    );
    expect(tokens.filter((token) => token.type === 'url').map((token) => token.value)).toEqual([
      'www.example.com/blog',
      'https://example.com/a?b=1',
    ]);
    expect(tokens.some((token) => token.type === 'mention')).toBe(false);
    expect(tokens.some((token) => token.type === 'hashtag')).toBe(false);
  });

  it('marks stored LinkedIn mention ranges as mentions', () => {
    const tokens = tokenizeRichText('Hello Maya Chen!', [{ start: 6, end: 15 }]);
    expect(tokens).toEqual([
      { type: 'text', value: 'Hello ' },
      { type: 'mention', value: 'Maya Chen' },
      { type: 'text', value: '!' },
    ]);
  });

  it('round-trips the text', () => {
    const text = 'a #b @c https://d.no e\n#f';
    expect(
      tokenizeRichText(text)
        .map((token) => token.value)
        .join('')
    ).toBe(text);
  });

  it('shortens links the way X prints them', () => {
    expect(shortDisplayUrl('https://www.example.com/blog/a-very-long-article-title')).toBe(
      'example.com/blog/a-very…'
    );
  });
});

describe('formatPreviewDate', () => {
  const now = Date.UTC(2026, 9, 14, 12, 0);

  it('reads «Just now» while drafting', () => {
    expect(formatPreviewDate({ kind: 'now' }, now, CONFIG)).toBe('Just now');
  });

  it('keeps a scheduled post past its slot at its booked time, not «3h»', () => {
    const overdue = formatPreviewDate({ kind: 'scheduled', at: now - 3 * 3_600_000 }, now, CONFIG);
    expect(overdue).toMatch(/Oct 14/);
    expect(overdue).not.toMatch(/ago/);
  });

  it('reads a recent publish relatively and a scheduled post as its booked date', () => {
    expect(formatPreviewDate({ kind: 'published', at: now - 3 * 3_600_000 }, now, CONFIG)).toMatch(
      /3h|3 hr/
    );
    const scheduled = formatPreviewDate(
      { kind: 'scheduled', at: Date.UTC(2026, 9, 20, 8, 30) },
      now,
      CONFIG
    );
    expect(scheduled).toMatch(/Oct 20/);
    expect(scheduled).toMatch(/\d{1,2}:30/);
  });
});

describe('linkCardUrl', () => {
  it('unfurls the first link of a text-only post on networks that show cards', () => {
    expect(linkCardUrl(post({ network: 'twitter', text: 'Read https://example.com/a now' }))).toBe(
      'https://example.com/a'
    );
    expect(linkCardUrl(post({ network: 'instagram', text: 'https://example.com/a' }))).toBeNull();
  });

  it('shows no card once a photo is attached, or when the preview is switched off', () => {
    expect(
      linkCardUrl(post({ network: 'facebook', text: 'https://example.com', media: [photo()] }))
    ).toBeNull();
    expect(
      linkCardUrl(
        post({ network: 'telegram', text: 'https://example.com', linkPreviewDisabled: true })
      )
    ).toBeNull();
  });

  it('uses the LinkedIn article URL over the text', () => {
    expect(
      linkCardUrl(
        post({ network: 'linkedin', text: 'see https://a.no', articleUrl: 'https://b.no/x' })
      )
    ).toBe('https://b.no/x');
  });
});

describe('the LinkedIn photo carousel (a swipeable document)', () => {
  const linkedin = (overrides: Partial<PreviewPost>) => post({ network: 'linkedin', ...overrides });

  it('is a document when the photos qualify, a grid otherwise', () => {
    const three = [photo(1), photo(2), photo(3)];
    expect(resolvePreviewFormat(linkedin({ media: three, documentFromMedia: true }))).toBe(
      'document'
    );
    expect(resolvePreviewFormat(linkedin({ media: three }))).toBe('multi_image');
    expect(resolvePreviewFormat(linkedin({ media: [photo()], documentFromMedia: true }))).toBe(
      'image'
    );
    expect(
      resolvePreviewFormat(linkedin({ media: [photo(1), video], documentFromMedia: true }))
    ).toBe('video');
  });
});

describe('links with brackets', () => {
  it('keeps the brackets that belong to the link', () => {
    const wiki = 'https://en.example.org/wiki/Rust_(language)';
    const linkIn = (text: string) => linkCardUrl(post({ network: 'twitter', text }));
    expect(linkIn(`See ${wiki}.`)).toBe(wiki);
    expect(linkIn(`(see ${wiki})`)).toBe(wiki);
    expect(linkIn('(see https://example.com/a)')).toBe('https://example.com/a');
  });

  it('unfurls a LinkedIn article also beside a photo', () => {
    const article = post({
      network: 'linkedin',
      articleUrl: 'https://example.com/a',
      media: [photo()],
    });
    expect(linkCardUrl(article)).toBe('https://example.com/a');
  });
});

describe('texts as people write them', () => {
  const linkIn = (text: string, network: PreviewNetworkId = 'twitter') =>
    linkCardUrl(post({ network, text }));

  it('leaves quotes of every kind and an ellipsis out of a link', () => {
    for (const text of [
      '«https://example.com/a»',
      '“https://example.com/a”',
      'https://example.com/a…',
    ]) {
      expect(linkIn(text)).toBe('https://example.com/a');
    }
  });

  it('ends a link where Japanese, Chinese or Korean runs on after it', () => {
    for (const text of [
      '詳細はhttps://example.com/aをご覧ください。',
      '「https://example.com/a」',
      '见https://example.com/a。',
      'https://example.com/a를 보세요',
    ]) {
      expect(linkIn(text)).toBe('https://example.com/a');
    }
  });

  it('files a square video under Shorts, and none when the app publishes no Shorts', () => {
    const square = { ...video, width: 1080, height: 1080, durationSeconds: 40 };
    const short = post({ network: 'youtube', media: [square] });
    expect(resolvePreviewFormat(short)).toBe('short');
    const networks = { youtube: { text: { seeMore: null }, formats: [] } };
    expect(resolvePreviewFormat(short, { ...DEFAULT_PREVIEW_RULES, networks })).toBe('video');
  });

  it('still marks what a fold leaves of a tagged name', () => {
    expect(tokenizeRichText('Hello Maya', [{ start: 6, end: 15 }])[1]).toEqual({
      type: 'mention',
      value: 'Maya',
    });
  });

  it('reads a post published after the preview opened as now', () => {
    const now = Date.UTC(2026, 9, 14, 12);
    const label = formatPreviewDate({ kind: 'published', at: now + 300_000 }, now, CONFIG);
    expect(label).toBe('now');
  });

  it('finds a link in a browser without `URL.canParse`', () => {
    const { canParse } = URL;
    Reflect.deleteProperty(URL, 'canParse');
    expect(linkIn('https://example.com/a')).toBe('https://example.com/a');
    expect(linkIn('https://[broken')).toBeNull();
    URL.canParse = canParse;
  });

  it('treats a network it does not know as a plain post', () => {
    const unknown = post({
      network: 'mastodon' as PreviewNetworkId,
      text: 'https://example.com/a',
    });
    expect(resolvePreviewFormat(unknown)).toBe('post');
    expect(linkCardUrl(unknown)).toBe('https://example.com/a');
  });

  it('keeps an apostrophe inside a link, and leaves quotes around it out', () => {
    const cube = "https://en.example.org/wiki/Rubik's_Cube";
    expect(linkIn(`See ${cube}.`)).toBe(cube);
    expect(linkIn("'https://example.com/a'")).toBe('https://example.com/a');
  });

  it('weighs every emoji as two on X, keycaps and flags too', () => {
    for (const emoji of ['🎉', '1️⃣', '🇳🇴', '👨‍👩‍👧', '❤️']) {
      expect(DEFAULT_PREVIEW_RULES.weigh(emoji)).toBe(2);
    }
  });

  it('leaves Arabic and Hindi punctuation out of a link', () => {
    for (const mark of ['،', '؛', '؟', '۔', '।']) {
      expect(linkIn(`https://example.com/a${mark} b`)).toBe('https://example.com/a');
    }
  });

  it('unfurls the first link, with or without a scheme', () => {
    expect(linkIn('www.example.com/a then https://example.com/b')).toBe(
      'https://www.example.com/a'
    );
  });

  it('weighs a letter with its accent typed apart as one', () => {
    expect(DEFAULT_PREVIEW_RULES.weigh('a\u030a')).toBe(1);
  });

  it('unfurls what the app itself calls a link', () => {
    const findLinks = (text: string) => [{ start: 4, end: text.length }];
    const bare = post({ network: 'twitter', text: 'See example.com/a' });
    expect(linkCardUrl(bare)).toBeNull();
    expect(linkCardUrl(bare, findLinks)).toBe('https://example.com/a');
  });

  it('keeps a Persian hashtag whole across its joiner', () => {
    const tag = '#می\u200cخواهم';
    expect(tokenizeRichText(`${tag} b`)[0]).toEqual({ type: 'hashtag', value: tag });
  });

  it('decides on the year in the zone the app writes in', () => {
    const tokyo = {
      ...CONFIG,
      formatters: {
        ...CONFIG.formatters,
        date: (instant: number, options: Intl.DateTimeFormatOptions, locale: string) =>
          new Intl.DateTimeFormat(locale, { timeZone: 'Asia/Tokyo', ...options }).format(instant),
      },
    };
    const at = Date.UTC(2026, 11, 31, 16);
    const label = formatPreviewDate({ kind: 'scheduled', at }, Date.UTC(2026, 11, 31, 12), tokyo);
    expect(label).toContain('Jan 1, 2027');
  });

  it('leaves a possessive out of a link, and keeps one in a path', () => {
    expect(linkIn("See https://example.com's menu")).toBe('https://example.com/');
    expect(linkIn('See https://example.com’s menu')).toBe('https://example.com/');
    expect(linkIn('See https://example.com/menu’s end')).toBe('https://example.com/menu');
    const path = "https://en.example.org/wiki/McDonald's";
    expect(linkIn(`See ${path} now`)).toBe(path);
  });

  it('ends a link at an emoji or a flag', () => {
    for (const emoji of ['👈', '🇳🇴', '❤️']) {
      expect(linkIn(`Menu: https://example.com/menu${emoji}`)).toBe('https://example.com/menu');
    }
  });

  it('ends a link at a dash without spaces, and keeps its own hyphens', () => {
    expect(linkIn('https://example.com/our-menu—open daily')).toBe('https://example.com/our-menu');
  });

  it('keeps the hyphens of a handle that is a domain name, and of no other', () => {
    const mentions = (text: string) =>
      tokenizeRichText(text)
        .filter((token) => token.type === 'mention')
        .map((token) => token.value);
    expect(mentions('By @fjord-flour.bsky.social.')).toEqual(['@fjord-flour.bsky.social']);
    expect(mentions('An @acme-led day, @maya.chen and @ola')).toEqual([
      '@acme',
      '@maya.chen',
      '@ola',
    ]);
  });

  it('takes an article address whole', () => {
    const article = (articleUrl: string) =>
      linkCardUrl(post({ network: 'linkedin', text: '', articleUrl }));
    expect(article('https://example.com/記事)')).toBe(new URL('https://example.com/記事)').href);
    expect(article('javascript:alert(1)')).toBeNull();
    expect(article('not an address')).toBeNull();
  });

  it('finds tags at the start, side by side and after a bracket', () => {
    const tags = tokenizeRichText('#one #two (@three) a#four x@y.no').filter(
      (token) => token.type === 'hashtag' || token.type === 'mention'
    );
    expect(tags.map((token) => token.value)).toEqual(['#one', '#two', '@three']);
  });

  it('unfurls a link on a network it does not know', () => {
    expect(linkIn('https://example.com/a', 'generic')).toBe('https://example.com/a');
  });

  it('keeps vowel signs and accents typed on their own inside a hashtag', () => {
    for (const tag of ['#हिन्दी', '#pa\u030aske']) {
      expect(tokenizeRichText(`a ${tag} b`)[1]).toEqual({ type: 'hashtag', value: tag });
    }
  });

  it('finds the Short behind a photo', () => {
    const vertical = { ...video, width: 1080, height: 1920, durationSeconds: 40 };
    expect(resolvePreviewFormat(post({ network: 'youtube', media: [photo(), vertical] }))).toBe(
      'short'
    );
  });

  it('never promises more time than a poll has', () => {
    expect(pollTimeLeft(90, CONFIG)).toBe('1 hour left');
    expect(pollTimeLeft(36 * 60, CONFIG)).toBe('1 day left');
    expect(pollTimeLeft(5, CONFIG)).toBe('5 minutes left');
  });
});

describe('links in a long text', () => {
  it('leaves the punctuation around a link out, however much there is', () => {
    const text = `(https://example.com/a)${'!'.repeat(50_000)}`;
    const started = performance.now();
    const links = tokenizeRichText(text).filter((token) => token.type === 'url');
    expect(links.map((token) => token.value)).toEqual(['https://example.com/a']);
    expect(linkCardUrl(post({ network: 'twitter', text }))).toBe('https://example.com/a');
    expect(performance.now() - started).toBeLessThan(1000);
  });
});
