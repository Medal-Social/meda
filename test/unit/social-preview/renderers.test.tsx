/**
 * The network renderers of the post preview engine, one network and format
 * at a time: the fold at the network's
 * cut-off, the crop per format, media counts, identity, link cards and the
 * network's own palette in light and dark, on a phone and on a desktop.
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ComponentType } from 'react';
import { describe, expect, it } from 'vitest';
import { resolvePreviewFormat } from '../../../src/social-preview/model/format.js';
import BlueskyRenderer from '../../../src/social-preview/networks/preview-renderer-bluesky.js';
import DiscordRenderer from '../../../src/social-preview/networks/preview-renderer-discord.js';
import FacebookRenderer from '../../../src/social-preview/networks/preview-renderer-facebook.js';
import GenericRenderer from '../../../src/social-preview/networks/preview-renderer-generic.js';
import GoogleBusinessRenderer from '../../../src/social-preview/networks/preview-renderer-google-business.js';
import InstagramRenderer from '../../../src/social-preview/networks/preview-renderer-instagram.js';
import LinkedInRenderer from '../../../src/social-preview/networks/preview-renderer-linkedin.js';
import PinterestRenderer from '../../../src/social-preview/networks/preview-renderer-pinterest.js';
import SnapchatRenderer from '../../../src/social-preview/networks/preview-renderer-snapchat.js';
import SubstackRenderer from '../../../src/social-preview/networks/preview-renderer-substack.js';
import TelegramRenderer from '../../../src/social-preview/networks/preview-renderer-telegram.js';
import ThreadsRenderer from '../../../src/social-preview/networks/preview-renderer-threads.js';
import TikTokRenderer from '../../../src/social-preview/networks/preview-renderer-tiktok.js';
import WorkspaceChatRenderer from '../../../src/social-preview/networks/preview-renderer-workspace-chat.js';
import XRenderer from '../../../src/social-preview/networks/preview-renderer-x.js';
import YouTubeRenderer from '../../../src/social-preview/networks/preview-renderer-youtube.js';
import { PreviewShell } from '../../../src/social-preview/shared/shell.js';
import type {
  PreviewFrame,
  PreviewLink,
  PreviewMediaItem,
  PreviewNetworkId,
  PreviewPost,
  PreviewRenderProps,
  PreviewTheme,
} from '../../../src/social-preview/types.js';

const NOW = Date.UTC(2026, 9, 14, 12, 0);
const photo = (n = 1): PreviewMediaItem => ({ url: `https://cdn.test/p${n}.jpg`, kind: 'image' });
const video: PreviewMediaItem = { url: 'https://stream.mux.com/abc123.m3u8', kind: 'video' };
const LINK: PreviewLink = {
  url: 'https://example.com/blog',
  title: 'Example blog',
  description: 'News from Example',
  image: 'https://cdn.test/og.jpg',
  siteName: 'Example',
};

const RENDERERS: Record<PreviewNetworkId, ComponentType<PreviewRenderProps>> = {
  twitter: XRenderer,
  linkedin: LinkedInRenderer,
  facebook: FacebookRenderer,
  instagram: InstagramRenderer,
  threads: ThreadsRenderer,
  tiktok: TikTokRenderer,
  youtube: YouTubeRenderer,
  pinterest: PinterestRenderer,
  bluesky: BlueskyRenderer,
  google_business: GoogleBusinessRenderer,
  snapchat: SnapchatRenderer,
  telegram: TelegramRenderer,
  discord: DiscordRenderer,
  slack: WorkspaceChatRenderer,
  teams: WorkspaceChatRenderer,
  google_chat: WorkspaceChatRenderer,
  substack: SubstackRenderer,
  generic: GenericRenderer,
};

function renderPreview(
  overrides: Partial<PreviewPost> & { network: PreviewNetworkId },
  options: { theme?: PreviewTheme; frame?: PreviewFrame; link?: PreviewLink | null } = {}
) {
  const post: PreviewPost = {
    identity: { name: 'Acme Studios', handle: 'acmestudios' },
    text: 'Hello',
    media: [],
    date: { kind: 'now' },
    ...overrides,
  };
  const format = resolvePreviewFormat(post);
  const Renderer = RENDERERS[post.network];
  const theme = options.theme ?? 'light';
  const frame = options.frame ?? 'desktop';
  const result = render(
    <PreviewShell network={post.network} format={format} theme={theme} frame={frame}>
      <Renderer
        post={post}
        format={format}
        theme={theme}
        frame={frame}
        link={options.link ?? null}
        now={NOW}
      />
    </PreviewShell>
  );
  const root = result.container.querySelector('[data-post-preview]') as HTMLElement;
  return { ...result, root, format };
}

const aspects = (root: HTMLElement) =>
  Array.from(root.querySelectorAll('[data-preview-media]')).map((el) =>
    el.getAttribute('data-aspect')
  );

describe('every network', () => {
  it.each(Object.keys(RENDERERS) as PreviewNetworkId[])(
    '%s shows the destination and the text',
    (network) => {
      // A Snapchat Story goes out without text; a Spotlight keeps it.
      const { root } = renderPreview({
        network,
        text: 'Autumn cuts are here',
        ...(network === 'snapchat' ? { format: 'spotlight' } : {}),
      });
      expect(root.getAttribute('data-post-preview')).toBe(network);
      expect(root.textContent).toContain('Autumn cuts are here');
      expect(root.textContent).toMatch(/Acme Studios|acmestudios/);
    }
  );

  it.each(Object.keys(RENDERERS) as PreviewNetworkId[])(
    '%s has no handler-less button',
    (network) => {
      const { root } = renderPreview({ network, text: 'x'.repeat(400), media: [photo()] });
      for (const button of Array.from(root.querySelectorAll('button'))) {
        // Every real control in a preview does something: «…more» or play.
        expect(button.matches('[data-see-more], [aria-label]')).toBe(true);
      }
    }
  );
});

describe('Instagram', () => {
  it('folds the caption after 125 characters and opens it on «more»', () => {
    const text = `${'Kaffe og kanelboller. '.repeat(10)}Slutt`;
    const { root } = renderPreview({ network: 'instagram', text, media: [photo()] });
    const paragraph = root.querySelector('[data-preview-text]') as HTMLElement;
    expect(paragraph.textContent).not.toContain('Slutt');
    fireEvent.click(within(root).getByRole('button', { name: 'more' }));
    expect(root.querySelector('[data-preview-text]')?.textContent).toContain('Slutt');
  });

  it('shows a Story caption, including an @mention, on the story frame', () => {
    const { root } = renderPreview({
      network: 'instagram',
      text: 'Tonight @example.com',
      media: [photo()],
      format: 'story',
    });
    expect(root.querySelector('[data-preview-text]')?.textContent).toContain('Tonight');
    expect(root.querySelector('[data-rich="mention"]')?.textContent).toBe('@example.com');
  });

  it('crops feed and carousel 4:5 and Reels and Stories 9:16', () => {
    expect(aspects(renderPreview({ network: 'instagram', media: [photo()] }).root)).toEqual([
      '4:5',
    ]);
    expect(aspects(renderPreview({ network: 'instagram', media: [video] }).root)).toEqual(['9:16']);
    expect(
      aspects(renderPreview({ network: 'instagram', media: [photo()], format: 'story' }).root)
    ).toEqual(['9:16']);
    const carousel = renderPreview({ network: 'instagram', media: [photo(1), photo(2), photo(3)] });
    expect(carousel.format).toBe('carousel');
    expect(aspects(carousel.root)).toEqual(['4:5', '4:5', '4:5']);
  });

  it('draws a Reel white on black whatever the app theme', () => {
    const { root } = renderPreview({ network: 'instagram', media: [video] }, { theme: 'light' });
    expect(root.getAttribute('data-theme')).toBe('dark');
  });

  it('keeps a Norwegian hashtag whole', () => {
    const { root } = renderPreview({ network: 'instagram', text: 'God #påske til alle' });
    expect(
      Array.from(root.querySelectorAll('[data-rich="hashtag"]')).map((el) => el.textContent)
    ).toEqual(['#påske']);
  });
});

describe('LinkedIn', () => {
  it('folds after three lines and shows no handle in the follower line', () => {
    const { root } = renderPreview({ network: 'linkedin', text: 'one\ntwo\nthree\nfour' });
    expect(root.querySelector('[data-preview-text]')?.textContent).not.toContain('four');
    expect(within(root).getByRole('button', { name: 'more' })).toBeInTheDocument();
    expect(root.textContent).not.toContain('@acmestudios');
  });

  it('lays out several photos and a poll', () => {
    const multi = renderPreview({ network: 'linkedin', media: [photo(1), photo(2), photo(3)] });
    expect(multi.format).toBe('multi_image');
    expect(multi.root.querySelectorAll('[data-preview-media]')).toHaveLength(3);
    const poll = renderPreview({ network: 'linkedin', poll: { options: ['Yes', 'No'] } });
    expect(poll.root.querySelector('[data-linkedin-poll]')?.textContent).toContain('Yes');
  });

  it('highlights a tagged person from the stored range', () => {
    const { root } = renderPreview({
      network: 'linkedin',
      text: 'Hello Maya Chen',
      mentions: [{ start: 6, end: 15 }],
    });
    expect(root.querySelector('[data-rich="mention"]')?.textContent).toBe('Maya Chen');
  });

  it('unfurls the link card of a text-only post', () => {
    const { root } = renderPreview(
      { network: 'linkedin', text: 'Read https://example.com/blog' },
      { link: LINK }
    );
    expect(root.querySelector('[data-link-card="linkedin"]')?.textContent).toContain(
      'Example blog'
    );
  });
});

describe('X', () => {
  it('folds past 280 with «Show more» and prints links short', () => {
    const { root } = renderPreview({
      network: 'twitter',
      text: `https://www.example.com/blog/a-very-long-article-title ${'x '.repeat(200)}`,
    });
    expect(within(root).getByRole('button', { name: 'Show more' })).toBeInTheDocument();
    expect(root.querySelector('[data-rich="url"]')?.textContent).toBe('example.com/blog/a-very…');
  });

  it('shares a 16:9 grid between two to four photos', () => {
    const { root } = renderPreview({ network: 'twitter', media: [photo(1), photo(2), photo(3)] });
    const grid = root.querySelector('[data-media-grid="x"]');
    expect(grid?.getAttribute('data-media-count')).toBe('3');
  });

  it('unfurls the large-image card on a single text post, not beside a poll', () => {
    const single = renderPreview(
      { network: 'twitter', text: 'Read https://example.com/blog' },
      { link: LINK }
    );
    expect(single.root.querySelector('[data-link-card="x"]')?.textContent).toContain(
      'Example blog'
    );
    single.unmount();
    const poll = renderPreview(
      { network: 'twitter', text: 'https://example.com/blog', poll: { options: ['A', 'B'] } },
      { link: LINK }
    );
    expect(poll.root.querySelector('[data-link-card]')).toBeNull();
  });

  it('renders a thread, a poll and a quote', () => {
    const thread = renderPreview({
      network: 'twitter',
      text: 'one',
      thread: [
        { text: 'two', media: [] },
        { text: 'three', media: [] },
      ],
    });
    expect(thread.root.querySelectorAll('[data-x-post]')).toHaveLength(3);
    const poll = renderPreview({
      network: 'twitter',
      poll: { options: ['A', 'B'], durationMinutes: 1440 },
    });
    expect(poll.root.querySelector('[data-x-poll]')?.textContent).toMatch(/1 day left/);
    const quote = renderPreview({ network: 'twitter', quoteUrl: 'https://x.com/example/status/1' });
    expect(quote.root.querySelector('[data-x-quote]')).not.toBeNull();
  });

  it('is black in dark and white in light, in X’s own colours', () => {
    const dark = renderPreview({ network: 'twitter' }, { theme: 'dark' });
    expect(dark.root.style.getPropertyValue('--pp-bg')).toBe('#000000');
    dark.unmount();
    const light = renderPreview({ network: 'twitter' }, { theme: 'light' });
    expect(light.root.style.getPropertyValue('--pp-bg')).toBe('#FFFFFF');
  });

  it('shows a scheduled post at its booked time, not «now»', () => {
    const { root } = renderPreview({
      network: 'twitter',
      date: { kind: 'scheduled', at: Date.UTC(2026, 9, 20, 8, 30) },
    });
    expect(root.textContent).toMatch(/Oct 20/);
    expect(root.textContent).not.toContain('Just now');
  });
});

describe('Facebook', () => {
  it('lays an album as one wide photo over three with «+N»', () => {
    const { root } = renderPreview({
      network: 'facebook',
      media: [photo(1), photo(2), photo(3), photo(4), photo(5)],
    });
    expect(root.querySelector('[data-media-more]')?.getAttribute('data-media-more')).toBe('1');
    expect(aspects(root)[0]).toBe('2:1');
  });

  it('shows its link card on a text-only post', () => {
    const { root } = renderPreview(
      { network: 'facebook', text: 'https://example.com' },
      { link: LINK }
    );
    expect(root.querySelector('[data-link-card="facebook"]')).not.toBeNull();
  });
});

describe('TikTok', () => {
  it('shows the attached photo or video, not an empty card', () => {
    const photoPost = renderPreview({ network: 'tiktok', media: [photo()] });
    expect(photoPost.format).toBe('photo');
    expect(aspects(photoPost.root)).toEqual(['9:16']);
    expect(photoPost.root.querySelector('[data-preview-media="placeholder"]')).toBeNull();
    photoPost.unmount();
    const videoPost = renderPreview({ network: 'tiktok', media: [video] });
    expect(videoPost.root.querySelector('[data-preview-media="video"]')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Play video' })).toBeInTheDocument();
  });
});

describe('YouTube', () => {
  it('follows the app theme in YouTube’s palette — never a white card in dark', () => {
    const { root } = renderPreview(
      { network: 'youtube', media: [video], title: 'Launch' },
      { theme: 'dark' }
    );
    expect(root.getAttribute('data-theme')).toBe('dark');
    expect(root.style.getPropertyValue('--pp-bg')).toBe('#0F0F0F');
    expect(root.textContent).toContain('Launch');
    expect(aspects(root)).toEqual(['16:9']);
  });

  it('draws a Short 9:16', () => {
    const { root } = renderPreview({ network: 'youtube', media: [video], format: 'short' });
    expect(aspects(root)).toEqual(['9:16']);
  });
});

describe('Pinterest, Google Business, Snapchat', () => {
  it('crops a Pin 2:3', () => {
    expect(aspects(renderPreview({ network: 'pinterest', media: [photo()] }).root)).toEqual([
      '2:3',
    ]);
  });

  it('gives a Google Business update its 4:3 photo and «Learn more» for a link', () => {
    const { root } = renderPreview({
      network: 'google_business',
      text: 'Open late on Friday https://example.com',
      media: [photo()],
    });
    expect(aspects(root)).toEqual(['4:3']);
    expect(root.textContent).toContain('Learn more');
  });

  it('shows a Google Business offer with its title, dates and code, and no button', () => {
    const { root, format } = renderPreview({
      network: 'google_business',
      format: 'offer',
      title: 'Autumn sale',
      dates: { start: '2026-10-20', end: '2026-10-27' },
      offer: { couponCode: 'AUTUMN20', terms: 'One per customer' },
      callToAction: 'ORDER',
      text: '20% off all cuts',
    });
    expect(format).toBe('offer');
    expect(root.textContent).toContain('Offer');
    expect(root.textContent).toContain('Autumn sale');
    expect(root.querySelector('[data-google-business-dates]')?.textContent).toMatch(
      /Oct 20.*Oct 27/
    );
    expect(root.querySelector('[data-google-business-coupon]')?.textContent).toBe('AUTUMN20');
    // Google ignores the button of an offer.
    expect(root.textContent).not.toContain('Order online');
  });

  it('shows a Pin’s title and link site', () => {
    const { root } = renderPreview({
      network: 'pinterest',
      media: [photo()],
      title: 'Autumn colours',
      linkUrl: 'https://www.example.com/autumn',
    });
    expect(root.textContent).toContain('Autumn colours');
    expect(root.querySelector('[data-pinterest-link]')?.textContent).toBe('example.com');
  });

  it('names the Snapchat destination and shows the text it keeps', () => {
    const text = 'x'.repeat(200);
    const spotlight = renderPreview({
      network: 'snapchat',
      media: [video],
      format: 'spotlight',
      text,
    });
    expect(spotlight.root.textContent).toContain('Spotlight');
    expect(spotlight.root.querySelector('[data-preview-text]')?.textContent).toHaveLength(160);
    spotlight.unmount();
    const saved = renderPreview({
      network: 'snapchat',
      media: [video],
      format: 'saved_story',
      text,
    });
    expect(saved.root.querySelector('[data-preview-text]')?.textContent).toHaveLength(45);
    saved.unmount();
    // A Story goes out without its text.
    const story = renderPreview({ network: 'snapchat', media: [video], format: 'story', text });
    expect(story.root.querySelector('[data-preview-text]')).toBeNull();
  });

  it('draws a video at its own shape, a vertical one letterboxed at 4:5', () => {
    const { root } = renderPreview({
      network: 'telegram',
      media: [{ ...video, width: 1080, height: 1920 }],
    });
    const button = root.querySelector('button[aria-label="Play video"]') as HTMLElement;
    expect(button.style.aspectRatio).toBe('0.8 / 1');
  });
});

describe('chat networks', () => {
  it('shows Telegram buttons, poll and link card', () => {
    const { root } = renderPreview(
      {
        network: 'telegram',
        text: 'Read https://example.com/blog',
        buttons: [[{ text: 'Book now', url: 'https://example.com/book' }]],
      },
      { link: LINK }
    );
    expect(root.querySelector('[data-telegram-buttons]')?.textContent).toContain('Book now');
    expect(root.querySelector('[data-link-card="chat"]')).not.toBeNull();
  });

  it('shows Discord embeds unless suppressed', () => {
    const embeds = [{ title: 'Launch', description: 'Today', color: '#5865F2' }];
    expect(
      renderPreview({ network: 'discord', embeds }).root.querySelector('[data-discord-embed]')
    ).not.toBeNull();
    expect(
      renderPreview({ network: 'discord', embeds, linkPreviewDisabled: true }).root.querySelector(
        '[data-discord-embed]'
      )
    ).toBeNull();
  });

  it('counts the photos past the fourth as «+N»', () => {
    const { root } = renderPreview({
      network: 'slack',
      media: [photo(1), photo(2), photo(3), photo(4), photo(5), photo(6)],
    });
    expect(root.querySelector('[data-media-more]')?.getAttribute('data-media-more')).toBe('2');
  });
});

describe('frames', () => {
  it('draws a phone frame with a status bar and a desktop column without', () => {
    const phone = renderPreview({ network: 'facebook' }, { frame: 'phone' });
    expect(phone.root.getAttribute('data-frame')).toBe('phone');
    expect(phone.root.textContent).toContain('9:41');
    phone.unmount();
    const desktop = renderPreview({ network: 'facebook' }, { frame: 'desktop' });
    expect(desktop.root.textContent).not.toContain('9:41');
  });
});
