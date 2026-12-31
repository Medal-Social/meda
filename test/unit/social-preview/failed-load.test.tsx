import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { type PreviewPost, SocialPreview } from '../../../src/social-preview/index.js';
import { LOADERS } from '../../../src/social-preview/registry.js';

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
