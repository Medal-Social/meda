import type { Meta, StoryObj } from '@storybook/react-vite';
import { type ReactNode, useEffect, useState } from 'react';
import {
  type PreviewNetworkId,
  type PreviewTheme,
  SocialPreview,
  SocialPreviewProvider,
  SocialPreviewThumbnail,
} from '../index.js';
import { networkLabel } from '../network-label.js';
import { EVERY_NETWORK, LINK, LONG_TEXT, NOW, POST_TYPES, sample } from './fixtures.js';

const readTheme = () => (document.documentElement.dataset.mode === 'dark' ? 'dark' : 'light');

/** Storybook's light / dark switch, as an app would pass its own theme. */
function useStoryTheme(): PreviewTheme {
  const [theme, setTheme] = useState<PreviewTheme>(readTheme);
  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(readTheme()));
    observer.observe(document.documentElement, { attributeFilter: ['data-mode'] });
    return () => observer.disconnect();
  }, []);
  return theme;
}

function Named({ name, children }: { name: string; children: ReactNode }) {
  return (
    <section aria-label={name} className="min-w-0 space-y-2">
      <h2 className="text-sm font-medium text-muted-foreground">{name}</h2>
      {children}
    </section>
  );
}

const GRID = 'grid items-start gap-8 md:grid-cols-2 xl:grid-cols-3';

interface StoryArgs {
  network: PreviewNetworkId;
  frame?: 'phone' | 'desktop';
  linkCard: boolean;
}

const meta: Meta<StoryArgs> = {
  title: 'Apps/Post/Social Preview',
  parameters: {
    a11y: {
      config: {
        rules: [
          // The networks' own colours are copied as they are, contrast included.
          { id: 'color-contrast', enabled: false },
          // These pages show the same carousel many times over; an app shows one.
          { id: 'landmark-unique', enabled: false },
        ],
      },
    },
  },
};

export default meta;
type Story = StoryObj<StoryArgs>;

export const Playground: Story = {
  args: { network: 'linkedin', linkCard: false },
  argTypes: {
    network: { control: 'select', options: EVERY_NETWORK.map((post) => post.network) },
    frame: { control: 'inline-radio', options: ['phone', 'desktop'] },
  },
  render: function Playground({ network, frame, linkCard }) {
    const post = EVERY_NETWORK.find((candidate) => candidate.network === network);
    return (
      <SocialPreview
        key={`${network}:${frame}`}
        post={linkCard || !post ? sample(network, { media: [] }) : post}
        link={linkCard ? LINK : null}
        frame={frame}
        theme={useStoryTheme()}
        now={NOW}
        frameToggle
      />
    );
  },
};

export const EveryNetwork: Story = {
  render: function EveryNetwork() {
    const theme = useStoryTheme();
    return (
      <div className={GRID}>
        {EVERY_NETWORK.map((post) => (
          <Named key={post.network} name={post.networkName ?? networkLabel(post.network)}>
            <SocialPreview post={post} theme={theme} now={NOW} />
          </Named>
        ))}
      </div>
    );
  },
};

export const PostTypes: Story = {
  render: function PostTypes() {
    const theme = useStoryTheme();
    return (
      <div className={GRID}>
        {POST_TYPES.map(({ name, post, link }) => (
          <Named key={name} name={name}>
            <SocialPreview post={post} link={link} theme={theme} now={NOW} />
          </Named>
        ))}
        <Named name="Thumbnail">
          <SocialPreviewThumbnail post={sample('instagram')} now={NOW} onOpen={() => undefined} />
        </Named>
      </div>
    );
  },
};

const ARABIC = {
  locale: 'ar',
  texts: {
    now: 'الآن',
    fold: { more: 'المزيد', showMore: 'عرض المزيد', seeMore: 'رؤية المزيد' },
    linkedin: { like: 'إعجاب', comment: 'تعليق', repost: 'إعادة نشر', send: 'إرسال' },
    facebook: { like: 'أعجبني', comment: 'تعليق', share: 'مشاركة' },
    poll: { noVotes: '0 أصوات', timeLeft: (duration: string) => `متبقٍ ${duration}` },
  },
};

export const RightToLeft: Story = {
  render: function RightToLeft() {
    const theme = useStoryTheme();
    const text = 'خبز طازج من الفرن كل صباح. #مخبز https://example.com';
    return (
      <div dir="rtl" lang="ar">
        <SocialPreviewProvider config={ARABIC}>
          <div className={GRID}>
            {[...EVERY_NETWORK, ...POST_TYPES.slice(1, 6).map(({ post }) => post)].map(
              (post, index) => (
                <SocialPreview
                  key={`${post.network}:${index < EVERY_NETWORK.length ? 'post' : index}`}
                  post={{ ...post, text }}
                  theme={theme}
                  now={NOW}
                />
              )
            )}
          </div>
        </SocialPreviewProvider>
      </div>
    );
  },
};

export const EditInPlace: Story = {
  render: function EditInPlace() {
    const theme = useStoryTheme();
    const [text, setText] = useState(LONG_TEXT);
    return (
      <div className={GRID}>
        {(['twitter', 'linkedin', 'instagram', 'tiktok'] as const).map((network) => (
          <SocialPreview
            key={network}
            post={sample(network, { text })}
            theme={theme}
            now={NOW}
            editor={
              <textarea
                aria-label={`Text for ${networkLabel(network)}`}
                value={text}
                onChange={(event) => setText(event.target.value)}
                className="field-sizing-content w-full resize-none bg-transparent focus-visible:outline-2 focus-visible:outline-(--pp-link)"
              />
            }
          />
        ))}
      </div>
    );
  },
};
