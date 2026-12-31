/**
 * Every word a preview prints or announces, in English. An app passes its own
 * through `<SocialPreviewProvider texts>`; what it leaves out stays English.
 * Network names are brand names and are not translated.
 */

export interface SocialPreviewTexts {
  /** Names the preview for a screen reader: «LinkedIn preview». */
  preview: (network: string) => string;
  loading: string;
  /** The preview could not be loaded or drawn, and the button that tries again. */
  failed: string;
  retry: string;
  /** The date of a post that is still being written. */
  now: string;
  playVideo: string;
  /** Stands where the photo or video goes while there is none. */
  emptyMedia: string;
  frame: { label: string; phone: string; desktop: string };
  /** The fold: Facebook says `seeMore`, X `showMore`, the rest `more`. */
  fold: { more: string; showMore: string; seeMore: string };
  poll: { noVotes: string; timeLeft: (duration: string) => string };
  carousel: {
    label: string;
    /** `aria-roledescription` of the carousel and of one slide. */
    role: string;
    slideRole: string;
    slide: (current: number, total: number) => string;
    counter: (current: number, total: number) => string;
    goTo: (current: number) => string;
    previous: string;
    next: string;
  };
  document: {
    label: string;
    /** The title of a photo document that has none. */
    untitled: string;
    page: (page: number, total: number) => string;
    counter: (page: number, total: number) => string;
    count: (total: number) => string;
    previous: string;
    next: string;
    remove: (page: number, total: number) => string;
  };
  thumbnail: { open: (network: string, name: string) => string; noText: string };
  x: { quoted: string };
  linkedin: { like: string; comment: string; repost: string; send: string };
  facebook: { like: string; comment: string; share: string };
  tiktok: { originalSound: (name: string) => string };
  youtube: { subscribe: string; untitled: string };
  pinterest: { save: string };
  googleBusiness: {
    offer: string;
    event: string;
    /** The button of an update that only links somewhere. */
    learnMore: string;
    /** The button the owner picked, by Google's action type. */
    buttons: Readonly<Record<string, string>>;
  };
  snapchat: { story: string; savedStory: string; spotlight: string };
  telegram: { poll: string; pinned: string };
  discord: { today: (time: string) => string };
}

export const DEFAULT_SOCIAL_PREVIEW_TEXTS: SocialPreviewTexts = {
  preview: (network) => `${network} preview`,
  loading: 'Loading',
  failed: 'The preview could not be shown',
  retry: 'Try again',
  now: 'Just now',
  playVideo: 'Play video',
  emptyMedia: 'Add a photo or video to see it here',
  frame: { label: 'Preview size', phone: 'Phone', desktop: 'Desktop' },
  fold: { more: 'more', showMore: 'Show more', seeMore: 'See more' },
  poll: { noVotes: '0 votes', timeLeft: (duration) => `${duration} left` },
  carousel: {
    label: 'Media carousel',
    role: 'carousel',
    slideRole: 'slide',
    slide: (current, total) => `Slide ${current} of ${total}`,
    counter: (current, total) => `${current}/${total}`,
    goTo: (current) => `Go to slide ${current}`,
    previous: 'Previous',
    next: 'Next',
  },
  document: {
    label: 'Document',
    untitled: 'Carousel',
    page: (page, total) => `Page ${page} of ${total}`,
    counter: (page, total) => `${page} / ${total}`,
    count: (total) => (total === 1 ? '1 page' : `${total} pages`),
    previous: 'Previous page',
    next: 'Next page',
    remove: (page, total) => `Remove page ${page} of ${total}`,
  },
  thumbnail: {
    open: (network, name) => `Open the ${network} preview for ${name}`,
    noText: 'No text yet',
  },
  x: { quoted: 'Quoting a post' },
  linkedin: { like: 'Like', comment: 'Comment', repost: 'Repost', send: 'Send' },
  facebook: { like: 'Like', comment: 'Comment', share: 'Share' },
  tiktok: { originalSound: (name) => `Original sound – ${name}` },
  youtube: { subscribe: 'Subscribe', untitled: 'Untitled video' },
  pinterest: { save: 'Save' },
  googleBusiness: {
    offer: 'Offer',
    event: 'Event',
    learnMore: 'Learn more',
    buttons: {
      BOOK: 'Book',
      ORDER: 'Order online',
      SHOP: 'Buy',
      LEARN_MORE: 'Learn more',
      SIGN_UP: 'Sign up',
      CALL: 'Call now',
    },
  },
  snapchat: { story: 'Story', savedStory: 'Saved story', spotlight: 'Spotlight' },
  telegram: { poll: 'Poll', pinned: 'Pinned message' },
  discord: { today: (time) => `Today at ${time}` },
};

/** An app's texts: any group, and any text in it, may be left out. */
export type SocialPreviewTextOverrides = {
  [Key in keyof SocialPreviewTexts]?: SocialPreviewTexts[Key] extends
    | string
    | ((...args: never[]) => string)
    ? SocialPreviewTexts[Key]
    : Partial<SocialPreviewTexts[Key]>;
};

export function mergeTexts(overrides: SocialPreviewTextOverrides | undefined): SocialPreviewTexts {
  if (!overrides) return DEFAULT_SOCIAL_PREVIEW_TEXTS;
  const merged: Record<string, unknown> = { ...DEFAULT_SOCIAL_PREVIEW_TEXTS };
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) continue;
    merged[key] =
      typeof value === 'object' ? { ...(merged[key] as object), ...(value as object) } : value;
  }
  const texts = merged as unknown as SocialPreviewTexts;
  // The button names are a map of their own: naming one keeps the others.
  const buttons = {
    ...DEFAULT_SOCIAL_PREVIEW_TEXTS.googleBusiness.buttons,
    ...overrides.googleBusiness?.buttons,
  };
  return { ...texts, googleBusiness: { ...texts.googleBusiness, buttons } };
}
