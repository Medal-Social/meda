/**
 * One lazily loaded renderer per network: a page that previews an Instagram
 * post downloads the Instagram renderer and nothing else. Each import is a
 * literal, so a bundler gives it its own chunk, named after its file.
 */

import { type ComponentType, lazy } from 'react';
import type { PreviewNetworkId, PreviewRenderProps } from './types.js';

type Loader = () => Promise<{ default: ComponentType<PreviewRenderProps> }>;

const LOADERS: Record<PreviewNetworkId, Loader> = {
  twitter: () => import('./networks/preview-renderer-x.js'),
  linkedin: () => import('./networks/preview-renderer-linkedin.js'),
  facebook: () => import('./networks/preview-renderer-facebook.js'),
  instagram: () => import('./networks/preview-renderer-instagram.js'),
  threads: () => import('./networks/preview-renderer-threads.js'),
  tiktok: () => import('./networks/preview-renderer-tiktok.js'),
  youtube: () => import('./networks/preview-renderer-youtube.js'),
  pinterest: () => import('./networks/preview-renderer-pinterest.js'),
  bluesky: () => import('./networks/preview-renderer-bluesky.js'),
  google_business: () => import('./networks/preview-renderer-google-business.js'),
  snapchat: () => import('./networks/preview-renderer-snapchat.js'),
  telegram: () => import('./networks/preview-renderer-telegram.js'),
  discord: () => import('./networks/preview-renderer-discord.js'),
  slack: () => import('./networks/preview-renderer-workspace-chat.js'),
  teams: () => import('./networks/preview-renderer-workspace-chat.js'),
  google_chat: () => import('./networks/preview-renderer-workspace-chat.js'),
  substack: () => import('./networks/preview-renderer-substack.js'),
  generic: () => import('./networks/preview-renderer-generic.js'),
};

/** Each network's renderer, made once so React keeps its identity across renders. */
export const RENDERERS = Object.fromEntries(
  Object.entries(LOADERS).map(([network, load]) => [network, lazy(load)])
) as unknown as Record<PreviewNetworkId, ComponentType<PreviewRenderProps>>;

/** Start downloading a renderer before it is shown (a thumbnail about to open). */
export function preloadSocialPreview(network: PreviewNetworkId): void {
  void LOADERS[network]().catch(() => undefined);
}
