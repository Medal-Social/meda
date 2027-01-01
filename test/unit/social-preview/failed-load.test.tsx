import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, expect, it, vi } from 'vitest';
import { type PreviewPost, SocialPreview } from '../../../src/social-preview/index.js';
import { LOADERS } from '../../../src/social-preview/registry.js';

// The first real download takes a while on a busy machine; these tests are about the failed ones.
beforeAll(async () => {
  await Promise.all([LOADERS.bluesky(), LOADERS.telegram(), LOADERS.discord()]);
}, 60_000);

it('downloads a renderer again after a failure, also for previews opened later', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const load = vi.spyOn(LOADERS, 'bluesky').mockRejectedValueOnce(new Error('offline'));
  const post: PreviewPost = {
    network: 'bluesky',
    identity: { name: 'Acme Studios' },
    text: 'Fresh bread',
    media: [],
    date: { kind: 'now' },
  };
  const first = render(<SocialPreview post={post} />);
  expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument();
  expect(load).toHaveBeenCalledOnce();

  // Opened after the failure, without pressing anything.
  const second = render(<SocialPreview post={{ ...post, text: 'Second preview' }} />);
  expect(await screen.findByText('Second preview')).toBeInTheDocument();
  second.unmount();

  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByText('Fresh bread')).toBeInTheDocument();
  first.unmount();
});

it('starts afresh when the reader comes back to a network whose retry failed too', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.spyOn(LOADERS, 'telegram')
    .mockRejectedValueOnce(new Error('offline'))
    .mockRejectedValueOnce(new Error('still offline'));
  const on = (network: PreviewPost['network']) => (
    <SocialPreview
      post={{
        network,
        identity: { name: 'Acme Studios' },
        text: `On ${network}`,
        media: [],
        date: { kind: 'now' },
      }}
    />
  );
  const view = render(on('telegram'));
  fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));
  await screen.findByRole('button', { name: 'Try again' });
  view.rerender(on('discord'));
  expect(await screen.findByText('On discord')).toBeInTheDocument();
  view.rerender(on('telegram'));
  expect(await screen.findByText('On telegram')).toBeInTheDocument();
});
