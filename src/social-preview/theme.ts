/**
 * Each network's own light and dark palette. A preview takes the
 * app's theme, but in the network's colours: X dark is black with #E7E9EA text,
 * LinkedIn dark is #1B1F23, YouTube dark #0F0F0F — not the app's card.
 *
 * The values reach the markup as CSS custom properties on the preview's root
 * (`--pp-bg`, `--pp-fg`, …), and every renderer paints with
 * `bg-(--pp-bg)`-style utilities, so one renderer serves both themes and no
 * file hard-codes a light-only `bg-white`.
 *
 * These are the networks' brand colours, not status colours: they are
 * literals on purpose and live only here.
 */

import type { CSSProperties } from 'react';
import type { PreviewNetworkId, PreviewTheme } from './types.js';

export interface NetworkPalette {
  /** Feed background. */
  bg: string;
  /** Primary text. */
  fg: string;
  /** Secondary text: handle, time, counts. */
  muted: string;
  /** Hairlines and card borders. */
  border: string;
  /** Links, #hashtags and @mentions. */
  link: string;
  /** A raised surface inside the post: link card, bubble, poll option. */
  surface: string;
  /** The network's action colour (Follow, Save, a CTA). */
  accent: string;
  /** Text on `accent`. */
  onAccent: string;
}

type PaletteSet = Record<PreviewTheme, NetworkPalette>;

const X: PaletteSet = {
  light: {
    bg: '#FFFFFF',
    fg: '#0F1419',
    muted: '#536471',
    border: '#EFF3F4',
    link: '#1D9BF0',
    surface: '#F7F9F9',
    accent: '#0F1419',
    onAccent: '#FFFFFF',
  },
  dark: {
    bg: '#000000',
    fg: '#E7E9EA',
    muted: '#71767B',
    border: '#2F3336',
    link: '#1D9BF0',
    surface: '#16181C',
    accent: '#EFF3F4',
    onAccent: '#0F1419',
  },
};

const LINKEDIN: PaletteSet = {
  light: {
    bg: '#FFFFFF',
    fg: '#191919',
    muted: '#666666',
    border: '#E8E8E8',
    link: '#0A66C2',
    surface: '#EEF3F8',
    accent: '#0A66C2',
    onAccent: '#FFFFFF',
  },
  dark: {
    bg: '#1B1F23',
    fg: '#E6E6E6',
    muted: '#A3A3A3',
    border: '#38434F',
    link: '#71B7FB',
    surface: '#293138',
    accent: '#71B7FB',
    onAccent: '#1B1F23',
  },
};

const FACEBOOK: PaletteSet = {
  light: {
    bg: '#FFFFFF',
    fg: '#050505',
    muted: '#65676B',
    border: '#CED0D4',
    link: '#0064D1',
    surface: '#F0F2F5',
    accent: '#0866FF',
    onAccent: '#FFFFFF',
  },
  dark: {
    bg: '#242526',
    fg: '#E4E6EB',
    muted: '#B0B3B8',
    border: '#3E4042',
    link: '#4599FF',
    surface: '#3A3B3C',
    accent: '#0866FF',
    onAccent: '#FFFFFF',
  },
};

const INSTAGRAM: PaletteSet = {
  light: {
    bg: '#FFFFFF',
    fg: '#000000',
    muted: '#737373',
    border: '#DBDBDB',
    link: '#00376B',
    surface: '#EFEFEF',
    accent: '#0095F6',
    onAccent: '#FFFFFF',
  },
  dark: {
    bg: '#000000',
    fg: '#F5F5F5',
    muted: '#A8A8A8',
    border: '#262626',
    link: '#E0F1FF',
    surface: '#262626',
    accent: '#0095F6',
    onAccent: '#FFFFFF',
  },
};

const THREADS: PaletteSet = {
  light: {
    bg: '#FFFFFF',
    fg: '#000000',
    muted: '#999999',
    border: '#E5E5E5',
    link: '#0095F6',
    surface: '#F5F5F5',
    accent: '#000000',
    onAccent: '#FFFFFF',
  },
  dark: {
    bg: '#101010',
    fg: '#F3F5F7',
    muted: '#777777',
    border: '#333638',
    link: '#3897F0',
    surface: '#1E1E1E',
    accent: '#F3F5F7',
    onAccent: '#101010',
  },
};

/** TikTok, Snapchat, Reels, Stories and Shorts are white on video in both themes. */
const VIDEO_OVERLAY: NetworkPalette = {
  bg: '#000000',
  fg: '#FFFFFF',
  muted: 'rgba(255, 255, 255, 0.75)',
  border: 'rgba(255, 255, 255, 0.2)',
  link: '#FFFFFF',
  surface: 'rgba(255, 255, 255, 0.16)',
  accent: '#FE2C55',
  onAccent: '#FFFFFF',
};

const YOUTUBE: PaletteSet = {
  light: {
    bg: '#FFFFFF',
    fg: '#0F0F0F',
    muted: '#606060',
    border: '#E5E5E5',
    link: '#065FD4',
    surface: '#F2F2F2',
    accent: '#0F0F0F',
    onAccent: '#FFFFFF',
  },
  dark: {
    bg: '#0F0F0F',
    fg: '#F1F1F1',
    muted: '#AAAAAA',
    border: '#3F3F3F',
    link: '#3EA6FF',
    surface: '#272727',
    accent: '#F1F1F1',
    onAccent: '#0F0F0F',
  },
};

const PINTEREST: PaletteSet = {
  light: {
    bg: '#FFFFFF',
    fg: '#111111',
    muted: '#767676',
    border: '#E9E9E9',
    link: '#111111',
    surface: '#EFEFEF',
    accent: '#E60023',
    onAccent: '#FFFFFF',
  },
  dark: {
    bg: '#111111',
    fg: '#F1F1F1',
    muted: '#A5A5A5',
    border: '#333333',
    link: '#F1F1F1',
    surface: '#2B2B2B',
    accent: '#E60023',
    onAccent: '#FFFFFF',
  },
};

const GOOGLE: PaletteSet = {
  light: {
    bg: '#FFFFFF',
    fg: '#202124',
    muted: '#5F6368',
    border: '#DADCE0',
    link: '#1A73E8',
    surface: '#F1F3F4',
    accent: '#1A73E8',
    onAccent: '#FFFFFF',
  },
  dark: {
    bg: '#202124',
    fg: '#E8EAED',
    muted: '#9AA0A6',
    border: '#3C4043',
    link: '#8AB4F8',
    surface: '#303134',
    accent: '#8AB4F8',
    onAccent: '#202124',
  },
};

const BLUESKY: PaletteSet = {
  light: {
    bg: '#FFFFFF',
    fg: '#0B0F14',
    muted: '#42576C',
    border: '#D4DBE2',
    link: '#1083FE',
    surface: '#F1F3F5',
    accent: '#1083FE',
    onAccent: '#FFFFFF',
  },
  dark: {
    bg: '#161E27',
    fg: '#F1F3F5',
    muted: '#93A5B7',
    border: '#2E4052',
    link: '#208BFE',
    surface: '#1E2936',
    accent: '#208BFE',
    onAccent: '#FFFFFF',
  },
};

const TELEGRAM: PaletteSet = {
  light: {
    bg: '#C8D7C0',
    fg: '#000000',
    muted: '#8D9BA8',
    border: '#E4E9EE',
    link: '#168ACD',
    surface: '#FFFFFF',
    accent: '#3390EC',
    onAccent: '#FFFFFF',
  },
  dark: {
    bg: '#0E1621',
    fg: '#F5F5F5',
    muted: '#6D7F8F',
    border: '#22303F',
    link: '#6AB3F3',
    surface: '#182533',
    accent: '#5288C1',
    onAccent: '#FFFFFF',
  },
};

const DISCORD: PaletteSet = {
  light: {
    bg: '#FFFFFF',
    fg: '#313338',
    muted: '#5C5E66',
    border: '#E3E5E8',
    link: '#006CE7',
    surface: '#F2F3F5',
    accent: '#5865F2',
    onAccent: '#FFFFFF',
  },
  dark: {
    bg: '#313338',
    fg: '#DBDEE1',
    muted: '#949BA4',
    border: '#3F4147',
    link: '#00A8FC',
    surface: '#2B2D31',
    accent: '#5865F2',
    onAccent: '#FFFFFF',
  },
};

const SLACK: PaletteSet = {
  light: {
    bg: '#FFFFFF',
    fg: '#1D1C1D',
    muted: '#616061',
    border: '#DDDDDD',
    link: '#1264A3',
    surface: '#F8F8F8',
    accent: '#007A5A',
    onAccent: '#FFFFFF',
  },
  dark: {
    bg: '#1A1D21',
    fg: '#D1D2D3',
    muted: '#ABABAD',
    border: '#35373B',
    link: '#1D9BD1',
    surface: '#222529',
    accent: '#007A5A',
    onAccent: '#FFFFFF',
  },
};

const TEAMS: PaletteSet = {
  light: {
    bg: '#F5F5F5',
    fg: '#242424',
    muted: '#616161',
    border: '#E0E0E0',
    link: '#5B5FC7',
    surface: '#FFFFFF',
    accent: '#5B5FC7',
    onAccent: '#FFFFFF',
  },
  dark: {
    bg: '#1F1F1F',
    fg: '#FFFFFF',
    muted: '#ADADAD',
    border: '#3D3D3D',
    link: '#7F85F5',
    surface: '#292929',
    accent: '#7F85F5',
    onAccent: '#1F1F1F',
  },
};

const SUBSTACK: PaletteSet = {
  light: {
    bg: '#FFFFFF',
    fg: '#363737',
    muted: '#757575',
    border: '#E6E6E6',
    link: '#FF6719',
    surface: '#F7F7F7',
    accent: '#FF6719',
    onAccent: '#FFFFFF',
  },
  dark: {
    bg: '#161616',
    fg: '#E8E8E8',
    muted: '#9A9A9A',
    border: '#2E2E2E',
    link: '#FF8A4C',
    surface: '#222222',
    accent: '#FF6719',
    onAccent: '#FFFFFF',
  },
};

/** No network of its own: the app's surfaces, whatever its theme. */
const GENERIC_COLORS: NetworkPalette = {
  bg: 'var(--card)',
  fg: 'var(--card-foreground)',
  muted: 'var(--muted-foreground)',
  border: 'var(--border)',
  link: 'var(--primary)',
  surface: 'var(--muted)',
  accent: 'var(--primary)',
  onAccent: 'var(--primary-foreground)',
};
const GENERIC: PaletteSet = { light: GENERIC_COLORS, dark: GENERIC_COLORS };

/** X's dim theme, for `<SocialPreview theme="dark" palette={X_DIM_PALETTE}>`. */
export const X_DIM_PALETTE: Partial<NetworkPalette> = {
  bg: '#15202B',
  fg: '#F7F9F9',
  muted: '#8B98A5',
  border: '#38444D',
  surface: '#1E2732',
};

const OVERLAY_SET: PaletteSet = { light: VIDEO_OVERLAY, dark: VIDEO_OVERLAY };

const SNAPCHAT_OVERLAY: NetworkPalette = {
  ...VIDEO_OVERLAY,
  accent: '#FFFC00',
  onAccent: '#000000',
};
const SNAPCHAT_SET: PaletteSet = { light: SNAPCHAT_OVERLAY, dark: SNAPCHAT_OVERLAY };

const PALETTES: Record<PreviewNetworkId, PaletteSet> = {
  twitter: X,
  linkedin: LINKEDIN,
  facebook: FACEBOOK,
  instagram: INSTAGRAM,
  threads: THREADS,
  tiktok: OVERLAY_SET,
  youtube: YOUTUBE,
  pinterest: PINTEREST,
  bluesky: BLUESKY,
  google_business: GOOGLE,
  snapchat: SNAPCHAT_SET,
  telegram: TELEGRAM,
  discord: DISCORD,
  slack: SLACK,
  teams: TEAMS,
  google_chat: GOOGLE,
  substack: SUBSTACK,
  generic: GENERIC,
};

function networkPalette(network: PreviewNetworkId, theme: PreviewTheme): NetworkPalette {
  return PALETTES[network][theme];
}

/** A palette as the `--pp-*` custom properties the renderers paint with. */
export function paletteStyle(palette: NetworkPalette, scheme: PreviewTheme): CSSProperties {
  return {
    '--pp-bg': palette.bg,
    '--pp-fg': palette.fg,
    '--pp-muted': palette.muted,
    '--pp-border': palette.border,
    '--pp-link': palette.link,
    '--pp-surface': palette.surface,
    // An empty frame, which still shows on a chat bubble of the surface colour.
    '--pp-frame': 'color-mix(in srgb, var(--pp-fg) 6%, var(--pp-surface))',
    '--pp-accent': palette.accent,
    '--pp-on-accent': palette.onAccent,
    colorScheme: scheme,
  } as CSSProperties;
}

/**
 * Formats drawn white-on-video whatever the app theme: Reels and Stories,
 * YouTube Shorts, every TikTok and every Snap.
 */
export function isOverlayFormat(network: PreviewNetworkId, format: string): boolean {
  if (network === 'tiktok' || network === 'snapchat') return true;
  if (network === 'instagram') return format === 'reel' || format === 'story';
  return network === 'youtube' && format === 'short';
}

/** The palette and colour scheme a post is painted in. */
export function resolvePalette(
  network: PreviewNetworkId,
  format: string,
  theme: PreviewTheme
): { palette: NetworkPalette; scheme: PreviewTheme } {
  if (isOverlayFormat(network, format)) {
    return {
      palette: networkPalette(network === 'snapchat' ? 'snapchat' : 'tiktok', 'dark'),
      scheme: 'dark',
    };
  }
  return { palette: networkPalette(network, theme), scheme: theme };
}
