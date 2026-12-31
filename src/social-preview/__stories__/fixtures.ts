import type { PreviewLink, PreviewMediaItem, PreviewNetworkId, PreviewPost } from '../types.js';

/** A made-up picture, drawn here so no photo has to be licensed or downloaded. */
function picture(hue: number, width: number, height: number): string {
  const size = Math.min(width, height);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}"><rect width="100%" height="100%" fill="hsl(${hue} 65% 78%)"/><circle cx="${width * 0.7}" cy="${height * 0.3}" r="${size * 0.12}" fill="hsl(${hue} 90% 93%)"/><path d="M0 ${height * 0.75}L${width * 0.3} ${height * 0.45}L${width * 0.55} ${height * 0.75}L${width * 0.75} ${height * 0.55}L${width} ${height * 0.8}V${height}H0Z" fill="hsl(${hue} 45% 38%)"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const HUES = [205, 28, 150, 340, 50, 265];

export const photo = (index: number, width = 1600, height = 1200): PreviewMediaItem => ({
  url: picture(HUES[index % HUES.length] ?? 0, width, height),
  kind: 'image',
  alt: `Mountains, sample picture ${index + 1}`,
});

export const video = (width: number, height: number): PreviewMediaItem => ({
  url: 'data:video/mp4;base64,',
  kind: 'video',
  posterUrl: picture(95, width, height),
  width,
  height,
  durationSeconds: 40,
});

export const NOW = Date.UTC(2026, 9, 14, 12);

export const TEXT = 'Fresh from the oven at seven. #påske @harbourcoffee';
export const LONG_TEXT = `Our winter menu is here: cardamom buns, rye loaves and a new hazelnut tart, baked every morning before the ferries leave. #winter
Thanks to @harbourcoffee for the beans.
All of it on https://example.com/winter-menu
The fourth line keeps going, so every feed has to fold the text in its own place and show the rest on a press.
Fifth line.
Sixth line.`;

export const LINK: PreviewLink = {
  url: 'https://example.com/how-we-bake',
  title: 'How we bake',
  description: 'Flour, water, salt and a slow night.',
  image: picture(265, 1200, 628),
  siteName: 'Example Bakery',
};

export function sample(
  network: PreviewNetworkId,
  overrides: Partial<PreviewPost> = {}
): PreviewPost {
  return {
    network,
    identity: { name: 'Fjord & Flour', handle: 'fjordflour', avatarUrl: picture(300, 200, 200) },
    text: TEXT,
    media: [photo(0)],
    date: { kind: 'now' },
    ...overrides,
  };
}

/** One post per network. */
export const EVERY_NETWORK: PreviewPost[] = [
  sample('twitter', { text: LONG_TEXT, media: [photo(0), photo(1), photo(2)] }),
  sample('linkedin', { text: LONG_TEXT }),
  sample('facebook', { text: LONG_TEXT, media: [0, 1, 2, 3, 4, 5].map((index) => photo(index)) }),
  sample('instagram', { text: LONG_TEXT, location: 'Harbour Square' }),
  sample('threads', { media: [photo(0), photo(1), photo(2)] }),
  sample('tiktok', { text: LONG_TEXT, media: [video(1080, 1920)] }),
  sample('youtube', { title: 'How we bake rye', text: LONG_TEXT, media: [video(1920, 1080)] }),
  sample('pinterest', { title: 'Winter breads', linkUrl: 'https://example.com/breads' }),
  sample('bluesky', { media: [photo(3), photo(4)] }),
  sample('google_business', { callToAction: 'ORDER' }),
  sample('snapchat', { format: 'spotlight', media: [video(1080, 1920)] }),
  sample('telegram'),
  sample('discord'),
  sample('slack'),
  sample('teams'),
  sample('google_chat'),
  sample('substack', { title: 'Notes from the bakery', text: LONG_TEXT }),
  sample('generic', { networkName: 'Mastodon' }),
];

const poll = { options: ['Rye', 'Sourdough', 'Both'], durationMinutes: 1440 };

/** The shapes a post can take on the networks that have more than one. */
export const POST_TYPES: Array<{ name: string; post: PreviewPost; link?: PreviewLink }> = [
  {
    name: 'X thread',
    post: sample('twitter', {
      thread: [
        { text: 'The dough rests for a night.', media: [photo(1)] },
        { text: 'Then it is baked at 250 degrees.', media: [] },
      ],
    }),
  },
  { name: 'X poll', post: sample('twitter', { media: [], poll }) },
  {
    name: 'X quote',
    post: sample('twitter', { media: [], quoteUrl: 'https://x.com/example/status/1' }),
  },
  { name: 'X link card', post: sample('twitter', { media: [] }), link: LINK },
  { name: 'LinkedIn poll', post: sample('linkedin', { media: [], poll }) },
  {
    name: 'LinkedIn photo document',
    post: sample('linkedin', {
      media: [photo(0, 1080, 1350), photo(1), photo(2)],
      documentFromMedia: true,
      documentTitle: 'Three breads to try',
    }),
  },
  { name: 'LinkedIn PDF', post: sample('linkedin', { media: [], hasDocument: true }) },
  { name: 'LinkedIn article', post: sample('linkedin', { media: [] }), link: LINK },
  { name: 'Facebook link card', post: sample('facebook', { media: [] }), link: LINK },
  { name: 'Facebook video', post: sample('facebook', { media: [video(1920, 1080)] }) },
  { name: 'Instagram carousel', post: sample('instagram', { media: [photo(0), photo(1)] }) },
  { name: 'Instagram Reel', post: sample('instagram', { media: [video(1080, 1920)] }) },
  { name: 'Instagram Story', post: sample('instagram', { format: 'story' }) },
  { name: 'Instagram without a photo', post: sample('instagram', { media: [] }) },
  {
    name: 'Threads thread',
    post: sample('threads', { thread: [{ text: 'The dough rests for a night.', media: [] }] }),
  },
  { name: 'TikTok photos', post: sample('tiktok', { media: [photo(0), photo(1)] }) },
  { name: 'YouTube Short', post: sample('youtube', { media: [video(1080, 1920)] }) },
  {
    name: 'Google Business offer',
    post: sample('google_business', {
      format: 'offer',
      title: 'Two for one',
      media: [],
      dates: { start: '2026-10-20', end: '2026-10-27' },
      offer: { couponCode: 'RYE2', terms: 'One per customer' },
      callToAction: 'SHOP',
    }),
  },
  {
    name: 'Telegram poll, pinned, with buttons',
    post: sample('telegram', {
      media: [],
      pinned: true,
      poll: { ...poll, question: 'Which one?' },
      buttons: [[{ text: 'See the menu', url: 'https://example.com' }]],
    }),
  },
  {
    name: 'Discord embed',
    post: sample('discord', {
      media: [],
      embeds: [
        {
          title: 'Winter menu',
          url: 'https://example.com',
          description: 'From today',
          color: '#5865F2',
          author: 'Bakery bot',
          fields: [
            { name: 'Opens', value: '07:00', inline: true },
            { name: 'Closes', value: '16:00', inline: true },
          ],
          footer: 'Sent this morning',
        },
      ],
    }),
  },
  {
    name: 'Scheduled',
    post: sample('linkedin', { date: { kind: 'scheduled', at: NOW + 6 * 86_400_000 } }),
  },
  {
    name: 'Published',
    post: sample('twitter', { date: { kind: 'published', at: NOW - 3 * 3_600_000 } }),
  },
];
