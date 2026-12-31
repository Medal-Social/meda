/**
 * Network names as the networks write them. Brand names are not translated.
 */

import type { PreviewNetworkId } from './types.js';

const LABELS: Record<PreviewNetworkId, string> = {
  twitter: 'X',
  linkedin: 'LinkedIn',
  facebook: 'Facebook',
  instagram: 'Instagram',
  threads: 'Threads',
  tiktok: 'TikTok',
  youtube: 'YouTube',
  pinterest: 'Pinterest',
  bluesky: 'Bluesky',
  google_business: 'Google Business Profile',
  snapchat: 'Snapchat',
  telegram: 'Telegram',
  discord: 'Discord',
  slack: 'Slack',
  teams: 'Microsoft Teams',
  google_chat: 'Google Chat',
  substack: 'Substack',
  generic: 'Post',
};

export function networkLabel(network: PreviewNetworkId): string {
  return LABELS[network] ?? network;
}

/** Whether this version has a look of its own for `network`; any other is drawn as `generic`. */
export function isKnownNetwork(network: string): network is PreviewNetworkId {
  return Object.hasOwn(LABELS, network);
}
