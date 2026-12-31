/**
 * `<SocialPreview>` as an app uses it: the lazy renderer, the frame switch,
 * what the provider hands in, editing in place, and accessibility of every
 * network in both themes.
 */
import { act, configure, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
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
import { RENDERERS } from '../../../src/social-preview/registry.js';

// Each renderer is loaded on first use, which takes a while on a busy machine.
configure({ asyncUtilTimeout: 4000 });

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
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(screen.getByRole('img', { name: 'Page 3 of 3' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Remove page 3 of 3' }));
    expect(onRemovePage).toHaveBeenCalledWith(2);
    view.rerender(<DocumentCarousel pages={pages.slice(0, 2)} title="Three tips" />);
    expect(screen.getByText('2 / 2')).toBeInTheDocument();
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
