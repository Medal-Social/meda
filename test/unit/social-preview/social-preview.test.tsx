/**
 * `<SocialPreview>` as an app uses it: the lazy renderer, the frame switch,
 * what the provider hands in, editing in place, and accessibility of every
 * network in both themes.
 */
import { act, configure, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import {
  DocumentCarousel,
  type PreviewNetworkId,
  type PreviewPost,
  SocialPreview,
  type SocialPreviewConfig,
  SocialPreviewProvider,
  SocialPreviewThumbnail,
  X_DIM_PALETTE,
} from '../../../src/social-preview/index.js';
import { LOADERS, RENDERERS } from '../../../src/social-preview/registry.js';

configure({ asyncUtilTimeout: 4000 });

// The first download of a renderer takes a while on a busy machine; no test is about that.
beforeAll(async () => {
  await Promise.all(Object.values(LOADERS).map((load) => load()));
}, 60_000);

const NETWORKS = Object.keys(RENDERERS) as PreviewNetworkId[];
const PHOTO = { url: 'https://cdn.test/p1.jpg', kind: 'image' as const, alt: 'A chair' };
const VIDEO = { url: 'https://cdn.test/v1.mp4', kind: 'video' as const };

function post(network: PreviewNetworkId, overrides: Partial<PreviewPost> = {}): PreviewPost {
  return {
    network,
    identity: { name: 'Acme Studios', handle: 'acmestudios' },
    text: 'Read https://example.com/blog #launch',
    media: [],
    date: { kind: 'now' },
    ...overrides,
  };
}

const article = () => document.querySelector<HTMLElement>('[data-post-preview]');
const loaded = () => waitFor(() => expect(article()?.textContent).toMatch(/acme ?studios/i));

describe('SocialPreview', () => {
  it('loads the renderer of its network and names the preview', async () => {
    render(<SocialPreview post={post('linkedin')} />);
    await loaded();
    expect(screen.getByRole('article', { name: 'LinkedIn preview' })).toBe(article());
    expect(article()?.dataset.frame).toBe('desktop');
  });

  it('keeps a picked frame for that network only', async () => {
    const view = render(<SocialPreview post={post('linkedin')} frameToggle />);
    fireEvent.click(screen.getByRole('button', { name: 'Phone' }));
    expect(article()?.dataset.frame).toBe('phone');
    view.rerender(<SocialPreview post={post('facebook')} frameToggle />);
    await waitFor(() => expect(article()?.dataset.frame).toBe('desktop'));
    view.rerender(<SocialPreview post={post('instagram')} frameToggle />);
    await waitFor(() => expect(article()?.dataset.frame).toBe('phone'));
  });

  it.each(NETWORKS)('puts the editor where the text was on %s', async (network) => {
    render(
      <SocialPreview
        post={post(network, {
          title: 'Launch',
          media: [PHOTO],
          thread: [{ text: 'Second post', media: [] }],
        })}
        editor={<textarea aria-label="Text" defaultValue="Hi" />}
      />
    );
    // One field, also in a thread: the follow-up posts keep their own text.
    expect(await screen.findAllByRole('textbox', { name: 'Text' })).toHaveLength(1);
    expect(article()?.textContent).not.toContain('Read https');
  });

  it.each(['instagram', 'youtube'] as const)(
    'shows the text on %s when the editor is switched off with `false`',
    async (network) => {
      render(<SocialPreview post={post(network, { title: 'Launch' })} editor={false} />);
      expect(await screen.findByText(/Read/)).toBeInTheDocument();
    }
  );

  it('calls another network by the name it is given', async () => {
    render(<SocialPreview post={post('generic', { networkName: 'Mastodon' })} />);
    await loaded();
    expect(screen.getByRole('article', { name: 'Mastodon preview' })).toBeInTheDocument();
    expect(article()?.textContent).toContain('Mastodon · Just now');
  });

  it('takes other colours for the network’s own', async () => {
    render(<SocialPreview post={post('twitter')} theme="dark" palette={X_DIM_PALETTE} />);
    await loaded();
    expect(article()?.style.getPropertyValue('--pp-bg')).toBe('#15202B');
    expect(article()?.style.getPropertyValue('--pp-link')).toBe('#1D9BF0');
  });

  it('shows a pinned Telegram post and a rich Discord embed', async () => {
    const view = render(<SocialPreview post={post('telegram', { pinned: true })} />);
    expect(await screen.findByText('Pinned message')).toBeInTheDocument();
    view.unmount();
    const embeds = [
      {
        title: 'Launch',
        author: 'Release bot',
        footer: 'v2',
        fields: [{ name: 'Day', value: '3' }],
      },
    ];
    render(<SocialPreview post={post('discord', { embeds })} />);
    expect(await screen.findByText('Release bot')).toBeInTheDocument();
    expect(screen.getByText('Day').tagName).toBe('DT');
    expect(screen.getByText('v2')).toBeInTheDocument();
  });
});

describe('SocialPreviewProvider', () => {
  const config: SocialPreviewConfig = {
    locale: 'nb-NO',
    texts: { now: 'Akkurat nå', fold: { more: 'mer' }, linkedin: { like: 'Liker' } },
    Image: ({ src, alt, options }) => <img src={`${src}?w=${options.width}`} alt={alt} />,
    Video: ({ src }) => <div data-player={src} />,
    videoPoster: () => 'https://cdn.test/still.jpg',
  };

  it('hands in texts one by one, keeping the rest', async () => {
    render(
      <SocialPreviewProvider config={config}>
        <SocialPreview post={post('linkedin', { text: 'a\nb\nc\nd' })} />
      </SocialPreviewProvider>
    );
    await loaded();
    expect(screen.getByRole('button', { name: 'mer' })).toBeInTheDocument();
    expect(article()?.textContent).toContain('Akkurat nå');
    expect(article()?.textContent).toContain('Liker');
    expect(article()?.textContent).toContain('Comment');
  });

  it('draws photos and plays videos with the app’s own parts', async () => {
    const view = render(
      <SocialPreviewProvider config={config}>
        <SocialPreview post={post('facebook', { media: [PHOTO] })} />
      </SocialPreviewProvider>
    );
    expect(await screen.findByRole('img', { name: 'A chair' })).toHaveAttribute(
      'src',
      'https://cdn.test/p1.jpg?w=1080'
    );
    view.unmount();
    render(
      <SocialPreviewProvider config={config}>
        <SocialPreview post={post('facebook', { media: [VIDEO] })} />
      </SocialPreviewProvider>
    );
    const play = await screen.findByRole('button', { name: 'Play video' });
    expect(play.querySelector('img')).toHaveAttribute('src', 'https://cdn.test/still.jpg');
    fireEvent.click(play);
    expect(document.querySelector('[data-player]')).toHaveAttribute('data-player', VIDEO.url);
  });

  it('folds and crops by the app’s rules', async () => {
    const rules = {
      networks: {
        instagram: {
          text: { seeMore: { chars: 4 } },
          formats: [
            { id: 'feed', honoured: true, aspect: { defaultCrop: { width: 1, height: 1 } } },
          ],
        },
      },
    };
    render(
      <SocialPreviewProvider config={{ rules }}>
        <SocialPreview post={post('instagram', { text: 'abcdefgh', media: [PHOTO] })} />
      </SocialPreviewProvider>
    );
    await loaded();
    expect(document.querySelector('[data-preview-text]')?.textContent).toContain('abcd…');
    expect(document.querySelector('[data-aspect]')).toHaveAttribute('data-aspect', '1:1');
  });

  it('shows a cover chosen after the first one failed to load', async () => {
    const film = (posterUrl: string) => (
      <SocialPreview post={post('facebook', { media: [{ ...VIDEO, posterUrl }] })} />
    );
    const view = render(film('https://cdn.test/first.jpg'));
    const play = await screen.findByRole('button', { name: 'Play video' });
    fireEvent.error(play.querySelector('img') as HTMLImageElement);
    expect(play.querySelector('img')).toBeNull();
    view.rerender(film('https://cdn.test/cover.jpg'));
    await waitFor(() => expect(play.querySelector('img')?.src).toContain('cover.jpg'));
  });
});

describe('awkward posts', () => {
  it('keeps the page alive when a renderer fails, and tries again', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let broken = true;
    const Image = () => {
      if (broken) throw new Error('boom');
      return <span>picture</span>;
    };
    const config: SocialPreviewConfig = { Image };
    render(
      <SocialPreviewProvider config={config}>
        <SocialPreview post={post('facebook', { media: [PHOTO] })} />
        <p>The rest of the page</p>
      </SocialPreviewProvider>
    );
    expect(await screen.findByRole('alert')).toHaveTextContent('The preview could not be shown');
    expect(screen.getByText('The rest of the page')).toBeInTheDocument();
    broken = false;
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('picture')).toBeInTheDocument();
    quiet.mockRestore();
  });

  it('gives the next post an attempt of its own after a failed one', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const config: SocialPreviewConfig = {
      Image: ({ src }) => {
        if (src === '/bad') throw new Error('boom');
        return <span>picture</span>;
      },
    };
    const show = (url: string) => (
      <SocialPreviewProvider config={config}>
        <SocialPreview post={post('facebook', { media: [{ ...PHOTO, url }] })} />
      </SocialPreviewProvider>
    );
    const view = render(show('/bad'));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    view.rerender(show('/good'));
    expect(await screen.findByText('picture')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it.each([
    ['discord', { embeds: [{ title: 'Launch' }], linkPreviewDisabled: true }],
    ['bluesky', { title: 'Left from another network' }],
    ['google_business', { offer: { couponCode: 'RYE2' } }],
  ] as const)('says nothing is written when %s draws none of it', async (network, extras) => {
    render(<SocialPreview post={post(network, { text: '', ...extras })} />);
    expect(await screen.findByText('No text yet')).toBeInTheDocument();
  });

  it('draws a network it does not know as a plain post', async () => {
    const unknown = post('mastodon' as PreviewNetworkId);
    render(
      <>
        <SocialPreview post={unknown} />
        <SocialPreviewThumbnail post={unknown} now={0} onOpen={() => undefined} />
      </>
    );
    await loaded();
    expect(screen.getByRole('article', { name: 'mastodon preview' })).toBeInTheDocument();
  });

  it('drops blank lines around the text and moves tagged people along', async () => {
    render(
      <SocialPreview
        post={post('linkedin', {
          text: '\n\n\nHello Maya Chen\n\n',
          mentions: [{ start: 9, end: 18 }],
        })}
      />
    );
    await loaded();
    expect(document.querySelector('[data-preview-text]')?.textContent).toBe('Hello Maya Chen');
    expect(document.querySelector('[data-rich="mention"]')?.textContent).toBe('Maya Chen');
  });

  it('drops blank lines around follow-up posts too', async () => {
    const thread = [{ text: '\n\nSecond post\n', media: [] }];
    render(<SocialPreview post={post('threads', { thread })} />);
    await loaded();
    const texts = [...document.querySelectorAll('[data-preview-text]')];
    expect(texts[1]?.textContent).toBe('Second post');
  });

  it('names a LinkedIn document whose title was emptied', async () => {
    const media = [PHOTO, { ...PHOTO, url: '/2' }];
    render(
      <SocialPreview
        post={post('linkedin', { media, documentFromMedia: true, documentTitle: ' ' })}
      />
    );
    expect(await screen.findByRole('region', { name: 'Carousel' })).toBeInTheDocument();
  });

  it('shows the film of a Pin that has a photo too', async () => {
    render(<SocialPreview post={post('pinterest', { media: [PHOTO, VIDEO] })} />);
    expect(await screen.findByRole('button', { name: 'Play video' })).toBeInTheDocument();
  });

  it('decides on an offer’s year in the zone the app writes in', async () => {
    const config: SocialPreviewConfig = {
      formatters: {
        date: (instant, options, locale) =>
          new Intl.DateTimeFormat(locale, { timeZone: 'Asia/Tokyo', ...options }).format(instant),
      },
    };
    render(
      <SocialPreviewProvider config={config}>
        <SocialPreview
          now={Date.UTC(2026, 11, 31, 16)}
          post={post('google_business', {
            format: 'offer',
            dates: { start: '2026-12-20', end: '2027-01-05' },
          })}
        />
      </SocialPreviewProvider>
    );
    expect(await screen.findByText('Dec 20, 2026 – Jan 5')).toBeInTheDocument();
  });

  it('says so when nothing is written yet, unless there is something to show', async () => {
    const view = render(<SocialPreview post={post('telegram', { text: ' ' })} />);
    expect(await screen.findByText('No text yet')).toBeInTheDocument();
    view.unmount();
    render(<SocialPreview post={post('telegram', { text: '', media: [PHOTO] })} />);
    await screen.findByRole('img', { name: 'A chair' });
    expect(screen.queryByText('No text yet')).toBeNull();
  });

  it('puts a quiet frame, with its description, in the place of a broken photo', async () => {
    render(<SocialPreview post={post('facebook', { media: [PHOTO] })} />);
    fireEvent.error(await screen.findByRole('img', { name: 'A chair' }));
    expect(screen.getByRole('img', { name: 'A chair' }).tagName).toBe('SPAN');
  });

  it('shows the film of a mix where only one item fits', async () => {
    render(<SocialPreview post={post('linkedin', { media: [PHOTO, VIDEO] })} />);
    expect(await screen.findByRole('button', { name: 'Play video' })).toBeInTheDocument();
  });

  it('gives the year of an offer that ends in another one', async () => {
    render(
      <SocialPreview
        now={Date.UTC(2026, 9, 14)}
        post={post('google_business', {
          format: 'offer',
          dates: { start: '2026-12-20', end: '2027-01-05' },
        })}
      />
    );
    expect(await screen.findByText('Dec 20 – Jan 5, 2027')).toBeInTheDocument();
  });
});

describe('review findings', () => {
  const lineHeights = (scroll: number, client: number) => {
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(scroll);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(client);
  };
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('holds text cut by characters to the line budget too, with one reachable «more»', async () => {
    lineHeights(200, 100);
    render(<SocialPreview post={post('facebook', { text: 'long line\n'.repeat(8) })} />);
    await loaded();
    const text = document.querySelector<HTMLElement>('[data-preview-text]');
    expect(text?.style.webkitLineClamp).toBe('5');
    const more = screen.getByRole('button', { name: 'See more' });
    expect(text?.contains(more)).toBe(false);
  });

  it('measures again when «more» appears after an unchanged text', async () => {
    lineHeights(60, 60);
    const draft = (text: string) => <SocialPreview post={post('linkedin', { text })} />;
    const view = render(draft('a\nb\nc'));
    await loaded();
    expect(screen.queryByRole('button', { name: 'more' })).toBeNull();
    // A fourth line: the same three stay, and «… more» wraps onto a hidden one.
    lineHeights(80, 60);
    view.rerender(draft('a\nb\nc\nd'));
    const more = await screen.findByRole('button', { name: 'more' });
    expect(document.querySelector('[data-preview-text]')?.contains(more)).toBe(false);
  });

  it('shows the whole picture of a Story video, as of a Story photo', async () => {
    const film = { ...VIDEO, posterUrl: '/still.jpg', width: 1920, height: 1080 };
    render(<SocialPreview post={post('instagram', { format: 'story', media: [film] })} />);
    const play = await screen.findByRole('button', { name: 'Play video' });
    expect(play.querySelector('img')?.className).toContain('object-contain');
  });

  it('shows the site of a LinkedIn article until its card is loaded', async () => {
    const articleUrl = 'https://www.example.com/a';
    render(<SocialPreview post={post('linkedin', { text: 'Hi', articleUrl })} />);
    await loaded();
    expect(document.querySelector('[data-link-card]')?.textContent).toContain('example.com');
  });

  it('shows no initial behind a logo, and brings it back when the logo is gone', async () => {
    const identity = { name: 'Zeta', avatarUrl: '/logo.png' };
    render(<SocialPreview post={post('facebook', { identity })} />);
    await screen.findByText('Zeta');
    const logo = document.querySelector<HTMLImageElement>('img[src="/logo.png"]');
    expect(logo?.parentElement?.textContent).toBe('');
    fireEvent.error(logo as HTMLImageElement);
    expect(screen.getByText('Z')).toBeInTheDocument();
  });

  it('names a link card by its site when the page has an empty title', async () => {
    const link = {
      url: 'https://www.example.com/a',
      title: '',
      description: null,
      image: null,
      siteName: ' ',
    };
    render(<SocialPreview post={post('telegram', { text: 'Hi' })} link={link} />);
    expect(await screen.findAllByText('example.com')).toHaveLength(2);
  });

  it.each([
    ['instagram', 'story'],
    ['instagram', 'reel'],
    ['tiktok', undefined],
  ] as const)('leaves the player under a %s %s caption within reach', async (network, format) => {
    const text = 'a\nb\nc\nd';
    render(<SocialPreview post={post(network, { format, text, media: [VIDEO] })} />);
    const more = await screen.findByRole('button', { name: 'more' });
    expect(more.className).toContain('pointer-events-auto');
    const caption = more.closest('[data-see-more-state]');
    expect(caption?.className).not.toContain('pointer-events-auto');
    fireEvent.click(more);
    expect(caption?.className).toContain('pointer-events-auto');
  });

  it('lets the pointer through between the dots over a slide', async () => {
    render(<SocialPreview post={post('instagram', { media: [VIDEO, PHOTO] })} />);
    const dot = await screen.findByRole('button', { name: 'Go to slide 1' });
    expect(dot.className).toContain('pointer-events-auto');
    expect(dot.parentElement?.className).toContain('pointer-events-none');
  });

  it('asks the image service for no crop the frame does not make', async () => {
    const asked: string[] = [];
    const config: SocialPreviewConfig = {
      Image: ({ alt, options }) => {
        asked.push(`${options.width}x${options.height ?? 'auto'} ${options.fit}`);
        return <span>{alt}</span>;
      },
    };
    const photos = (count: number) =>
      Array.from({ length: count }, (_, index) => ({ ...PHOTO, url: `/${index}` }));
    const askedFor = async (previewed: PreviewPost) => {
      asked.length = 0;
      const view = render(
        <SocialPreviewProvider config={config}>
          <SocialPreview post={previewed} />
        </SocialPreviewProvider>
      );
      await screen.findAllByText('A chair');
      view.unmount();
      return [...new Set(asked)];
    };
    expect(await askedFor(post('instagram', { format: 'story', media: photos(1) }))).toEqual([
      '1080xauto scale-down',
    ]);
    expect(await askedFor(post('twitter', { media: photos(2) }))).toEqual(['540x608 cover']);
    expect(await askedFor(post('twitter', { media: photos(3) }))).toEqual([
      '540x608 cover',
      '540x304 cover',
    ]);
    expect(await askedFor(post('bluesky', { media: photos(4) }))).toEqual(['540x304 cover']);
  });

  it('stops the app’s own player when its slide is swiped away', async () => {
    const config: SocialPreviewConfig = { Video: () => <div data-player="" /> };
    render(
      <SocialPreviewProvider config={config}>
        <SocialPreview post={post('instagram', { media: [VIDEO, PHOTO] })} />
      </SocialPreviewProvider>
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Play video' }));
    expect(document.querySelector('[data-player]')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(document.querySelector('[data-player]')).toBeNull();
  });

  it('stops a Threads video that is scrolled out of the strip', async () => {
    let report: (entries: unknown[]) => void = () => undefined;
    class Observer {
      constructor(callback: (entries: unknown[]) => void) {
        report = callback;
      }
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal('IntersectionObserver', Observer);
    render(<SocialPreview post={post('threads', { media: [VIDEO, PHOTO] })} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Play video' }));
    const [tile] = screen.getByRole('region', { name: 'Media carousel' }).children;
    act(() => report([{ target: tile, intersectionRatio: 1 }]));
    expect(document.querySelector('video')).not.toBeNull();
    act(() => report([{ target: tile, intersectionRatio: 0 }]));
    expect(document.querySelector('video')).toBeNull();
    vi.unstubAllGlobals();
  });

  it.each([
    ['instagram', 'reel'],
    ['instagram', 'story'],
    ['tiktok', undefined],
    ['youtube', 'short'],
    ['snapchat', 'spotlight'],
  ] as const)('keeps a growing editor inside a %s %s', async (network, format) => {
    render(
      <SocialPreview
        post={post(network, { format, media: [VIDEO] })}
        editor={<textarea aria-label="Text" />}
      />
    );
    const field = await screen.findByRole('textbox', { name: 'Text' });
    expect(field.parentElement?.className).toMatch(/max-h-.*overflow-y-auto/);
  });

  it('gives every poll answer its own key, whatever is written', async () => {
    const warned = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <SocialPreview
        post={post('twitter', { poll: { options: ['A', 'A', 'A#1', '#1', '', ''] } })}
      />
    );
    expect(await screen.findByText('A#1')).toBeInTheDocument();
    expect(warned).not.toHaveBeenCalled();
  });

  it('draws the arrows of TikTok photos white on dark, whatever the app’s theme', async () => {
    render(<SocialPreview post={post('tiktok', { media: [PHOTO, { ...PHOTO, url: '/2' }] })} />);
    const next = await screen.findByRole('button', { name: 'Next' });
    expect(next.className).toContain('text-white');
  });

  it('scrolls an opened caption over a video instead of pushing it out of the frame', async () => {
    render(<SocialPreview post={post('tiktok', { text: 'a\nb\nc\nd', media: [VIDEO] })} />);
    fireEvent.click(await screen.findByRole('button', { name: 'more' }));
    const caption = document.querySelector('[data-see-more-state="expanded"]');
    expect(caption).toHaveAttribute('tabindex', '0');
    expect(caption?.className).toContain('overflow-y-auto');
  });

  it('shows a new video’s own still, not the player of the one it replaced', async () => {
    const film = (url: string) => (
      <SocialPreview post={post('facebook', { media: [{ ...VIDEO, url }] })} />
    );
    const view = render(film('https://cdn.test/a.mp4'));
    fireEvent.click(await screen.findByRole('button', { name: 'Play video' }));
    expect(document.querySelector('video')).not.toBeNull();
    view.rerender(film('https://cdn.test/b.mp4'));
    expect(await screen.findByRole('button', { name: 'Play video' })).toBeInTheDocument();
    expect(document.querySelector('video')).toBeNull();
  });

  it.each(['twitter', 'threads'] as const)(
    'keeps a follow-up on %s in place while it is typed',
    async (network) => {
      const draft = (text: string) => (
        <SocialPreview post={post(network, { thread: [{ text, media: [VIDEO] }] })} />
      );
      const view = render(draft('Second'));
      const play = await screen.findByRole('button', { name: 'Play video' });
      view.rerender(draft('Second post'));
      await screen.findByText('Second post');
      expect(screen.getByRole('button', { name: 'Play video' })).toBe(play);
    }
  );

  it('shows a poll or a quote together with the thread on X', async () => {
    const thread = [{ text: 'Second post', media: [] }];
    const view = render(
      <SocialPreview post={post('twitter', { thread, poll: { options: ['Rye', 'Both'] } })} />
    );
    expect(await screen.findByText('Rye')).toBeInTheDocument();
    expect(screen.getByText('Second post')).toBeInTheDocument();
    view.unmount();
    render(<SocialPreview post={post('twitter', { thread, quoteUrl: 'https://x.com/a/1' })} />);
    expect(await screen.findByText('Quoting a post')).toBeInTheDocument();
    expect(screen.getByText('Second post')).toBeInTheDocument();
  });

  it('never moves an offer’s dates to another day, whatever zone the app writes in', async () => {
    const config: SocialPreviewConfig = {
      formatters: {
        date: (instant, options, locale) =>
          new Intl.DateTimeFormat(locale, { timeZone: 'Pacific/Honolulu', ...options }).format(
            instant
          ),
      },
    };
    const dates = { start: '2026-10-20', end: '2026-10-27T18:00' };
    render(
      <SocialPreviewProvider config={config}>
        <SocialPreview
          now={Date.UTC(2026, 9, 14)}
          post={post('google_business', { format: 'offer', dates })}
        />
      </SocialPreviewProvider>
    );
    expect(await screen.findByText(/Oct 20 – Oct 27, 6:00/)).toBeInTheDocument();
  });

  it('keeps the other button names when an app names one', async () => {
    const texts = { googleBusiness: { buttons: { ORDER: 'Bestill' } } };
    render(
      <SocialPreviewProvider config={{ texts }}>
        <SocialPreview post={post('google_business', { callToAction: 'CALL' })} />
      </SocialPreviewProvider>
    );
    expect(await screen.findByText('Call now')).toBeInTheDocument();
  });

  it('takes the direction of an Instagram caption from the caption, not the handle', async () => {
    render(<SocialPreview post={post('instagram', { text: 'خبز طازج' })} />);
    await loaded();
    expect(document.querySelector('[data-preview-text]')?.firstElementChild?.tagName).toBe('BDI');
  });

  it('gives a chat bubble with photos a width of its own', async () => {
    const sized = { ...PHOTO, width: 1600, height: 1200 };
    render(<SocialPreview post={post('telegram', { text: '', media: [sized] })} />);
    const frame = (await screen.findByRole('img', { name: 'A chair' })).closest(
      '[data-chat-style]'
    );
    expect(frame?.querySelector('.inline-block')).toBeNull();
  });

  it('gives a text field in a chat bubble the width of the message', async () => {
    render(<SocialPreview post={post('teams')} editor={<textarea aria-label="Text" />} />);
    const field = await screen.findByRole('textbox', { name: 'Text' });
    expect(field.closest('.inline-block')).toBeNull();
  });

  it('says «Today» on Discord by the zone the app writes in', async () => {
    const zone = 'Europe/Oslo';
    const config: SocialPreviewConfig = {
      formatters: {
        date: (instant, options, locale) =>
          new Intl.DateTimeFormat(locale, { timeZone: zone, ...options }).format(instant),
      },
    };
    // 23:30 and 00:30 in Oslo: an hour apart, on two days.
    const now = Date.UTC(2026, 9, 14, 21, 30);
    const at = now + 3_600_000;
    render(
      <SocialPreviewProvider config={config}>
        <SocialPreview now={now} post={post('discord', { date: { kind: 'scheduled', at } })} />
      </SocialPreviewProvider>
    );
    await loaded();
    expect(article()?.textContent).toContain('10/15/26');
    expect(article()?.textContent).not.toContain('Today');
  });

  it('gives a link card in a chat bubble the width of the message', async () => {
    const link = {
      url: 'https://example.com',
      title: 'Hi',
      description: null,
      image: '/card.jpg',
      siteName: null,
    };
    render(<SocialPreview post={post('telegram')} link={link} />);
    await screen.findByText('Hi');
    expect(document.querySelector('[data-chat-style] .inline-block')).toBeNull();
  });

  it('starts folded for the next account on the same network', async () => {
    const from = (name: string) => (
      <SocialPreview
        post={post('linkedin', { text: 'a\nb\nc\nd', identity: { name, handle: '' } })}
      />
    );
    const view = render(from('Acme Studios'));
    fireEvent.click(await screen.findByRole('button', { name: 'more' }));
    expect(screen.queryByRole('button', { name: 'more' })).toBeNull();
    view.rerender(from('Other Studios'));
    expect(await screen.findByRole('button', { name: 'more' })).toBeInTheDocument();
  });

  it('never cuts an emoji of a Snap in half', async () => {
    const text = `${'a'.repeat(44)}🎉 tail`;
    render(<SocialPreview post={post('snapchat', { format: 'saved_story', text })} />);
    await loaded();
    expect(document.querySelector('[data-preview-text]')?.textContent).toBe('a'.repeat(44));
  });
});

describe('keyboard', () => {
  it('stays in the preview when the button it pressed goes away', async () => {
    const view = render(<SocialPreview post={post('linkedin', { text: 'a\nb\nc\nd' })} />);
    const more = await screen.findByRole('button', { name: 'more' });
    more.focus();
    fireEvent.click(more);
    expect(document.activeElement).toHaveAttribute('data-preview-text');
    expect(document.activeElement?.textContent).toContain('d');
    view.unmount();
    render(<SocialPreview post={post('facebook', { media: [VIDEO] })} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Play video' }));
    expect(document.activeElement?.querySelector('video')).not.toBeNull();
  });

  it('can scroll the Threads photo strip', async () => {
    render(<SocialPreview post={post('threads', { media: [PHOTO, { ...PHOTO, url: '/2' }] })} />);
    expect(await screen.findByRole('region', { name: 'Media carousel' })).toHaveAttribute(
      'tabindex',
      '0'
    );
  });
});

describe('SocialPreviewThumbnail', () => {
  it('opens on a press and says which network and account', () => {
    const onOpen = vi.fn();
    render(
      <SocialPreviewThumbnail post={post('threads', { text: ' ' })} now={0} onOpen={onOpen} />
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Open the Threads preview for Acme Studios' })
    );
    expect(onOpen).toHaveBeenCalledOnce();
    expect(screen.getByText('No text yet')).toBeInTheDocument();
  });
});

describe('DocumentCarousel', () => {
  const pages = [1, 2, 3].map((n) => ({
    url: `https://cdn.test/${n}.jpg`,
    kind: 'image' as const,
  }));

  it('turns pages, stops at the ends and removes the one on show', () => {
    const onRemovePage = vi.fn();
    const view = render(
      <DocumentCarousel pages={pages} title="Three tips" onRemovePage={onRemovePage} />
    );
    expect(screen.getByRole('button', { name: 'Previous page' })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
    const next = screen.getByRole('button', { name: 'Next page' });
    next.focus();
    fireEvent.click(next);
    fireEvent.click(next);
    fireEvent.click(next);
    expect(screen.getByRole('img', { name: 'Page 3 of 3' })).toBeInTheDocument();
    // Still there for the keyboard at the last page.
    expect(next).toHaveFocus();
    expect(next).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Remove page 3 of 3' }));
    expect(onRemovePage).toHaveBeenCalledWith(2);
    view.rerender(<DocumentCarousel pages={pages.slice(0, 2)} title="Three tips" />);
    expect(screen.getByText('2 / 2')).toBeInTheDocument();
    view.rerender(<DocumentCarousel pages={pages.slice(0, 1)} title="Three tips" />);
    expect(screen.getByText('1 page')).toBeInTheDocument();
  });
});

describe('accessibility', () => {
  // The networks' own colours are copied as they are, contrast included.
  const options = { rules: { 'color-contrast': { enabled: false } } };

  it.each(NETWORKS)('%s has no violations, light or dark', async (network) => {
    for (const theme of ['light', 'dark'] as const) {
      const view = render(
        <SocialPreview
          post={post(network, { text: 'x '.repeat(400), media: [PHOTO, { ...PHOTO, url: '/2' }] })}
          theme={theme}
          frameToggle
        />
      );
      await loaded();
      expect(await axe(view.container, options)).toHaveNoViolations();
      view.unmount();
    }
  });
});

describe('typing', () => {
  it('redraws five previews per keystroke well within a slow machine’s budget', async () => {
    const networks = ['instagram', 'linkedin', 'twitter', 'facebook', 'tiktok'] as const;
    const draw = (text: string) => (
      <>
        {networks.map((network) => (
          <SocialPreview key={network} post={post(network, { text, media: [PHOTO] })} />
        ))}
      </>
    );
    const view = render(draw('#påske '));
    await waitFor(() =>
      expect(document.querySelectorAll('[data-preview-text]')).toHaveLength(networks.length)
    );
    const started = performance.now();
    for (let count = 1; count <= 40; count += 1) {
      act(() => view.rerender(draw(`#påske ${'a'.repeat(count)}`)));
    }
    expect(article()?.textContent).toContain('a'.repeat(40));
    expect((performance.now() - started) / 40).toBeLessThan(60);
  });
});
