import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  type PreviewLink,
  type PreviewNetworkId,
  type PreviewPost,
  type PreviewTheme,
  SocialPreview,
} from '../index.js';
import { EVERY_NETWORK, LINK, LONG_TEXT, NOW, photo, sample, video } from './fixtures.js';

const LONG_NAME = {
  name: 'The Very Long Named Community Bakery and Coffee House of the Northern Harbour District',
  handle: 'theverylongnamedcommunitybakeryandcoffeehouseofthenorth',
};
const LONG_WORD =
  'Donaudampfschifffahrtselektrizitätenhauptbetriebswerkbauunterbeamtengesellschaft';
const GONE = { url: '/not-there.jpg', kind: 'image' as const, alt: 'Rye loaves on a shelf' };
const poll = {
  question: 'Which one do we bake for the winter market this year?',
  durationMinutes: 90,
};

interface Case {
  post: Partial<PreviewPost>;
  link?: PreviewLink;
  width?: number;
}

/** What real posts bring that a tidy sample does not. */
const CASES = {
  'Long names': {
    post: {
      identity: LONG_NAME,
      title: LONG_NAME.name,
      location: LONG_NAME.name,
      date: { kind: 'scheduled', at: NOW + 40 * 86_400_000 },
    },
  },
  'Long words and links': {
    post: {
      text: `${LONG_WORD} https://example.com/${'a'.repeat(120)} #${LONG_WORD}`,
      title: LONG_WORD,
      media: [],
    },
  },
  'Narrow column': {
    width: 260,
    post: { title: 'Winter breads', media: [photo(0), photo(1), photo(2)], identity: LONG_NAME },
  },
  'Paragraphs longer than the fold': {
    post: { text: `${LONG_TEXT.replaceAll('\n', ' ')}\n`.repeat(6), media: [video(1080, 1920)] },
  },
  'Photo with one word': { post: { text: 'Hi', media: [photo(0)] } },
  'Nothing written yet': { post: { text: '', media: [] } },
  'Blank lines around the text': { post: { text: '\n\n\nHi\n\nthere\n\n', media: [] } },
  'Broken photo': { post: { media: [GONE] } },
  'One broken photo of three': { post: { media: [photo(0), GONE, photo(2)] } },
  'Very tall photo': { post: { media: [photo(0, 600, 3000)] } },
  'Very wide photo': { post: { media: [photo(0, 3000, 500)] } },
  'Photos and a video': { post: { media: [photo(0), video(1080, 1920), photo(2), photo(3)] } },
  'Video without a still': { post: { media: [{ url: '/film.mp4', kind: 'video' }] } },
  'Twenty photos': { post: { media: Array.from({ length: 20 }, (_, index) => photo(index)) } },
  'Link card without a title or picture': {
    post: { media: [] },
    link: {
      url: 'https://example.com/x',
      title: null,
      description: null,
      image: '/not-there.jpg',
      siteName: null,
    },
  },
  'Link card with too much text': {
    post: { media: [] },
    link: {
      ...LINK,
      title: `${LONG_WORD} ${LONG_WORD}`,
      description: 'A long description. '.repeat(30),
    },
  },
  'Long poll embed offer and buttons': {
    post: {
      media: [],
      format: 'offer',
      title: LONG_WORD,
      dates: { start: '2026-10-20T08:00', end: '2027-01-27T18:00' },
      offer: { couponCode: LONG_WORD, terms: `${LONG_WORD} and more terms` },
      callToAction: 'ORDER',
      poll: {
        ...poll,
        options: [LONG_WORD, 'A second answer that is also rather long to read', 'No'],
      },
      buttons: [
        [1, 2, 3, 4].map((n) => ({
          text: `A long button number ${n}`,
          url: 'https://example.com',
        })),
      ],
      embeds: [
        {
          title: LONG_WORD,
          url: 'https://example.com',
          author: LONG_WORD,
          description: LONG_WORD,
          imageUrl: '/not-there.jpg',
          fields: [
            { name: LONG_WORD, value: LONG_WORD, inline: true },
            { name: 'B', value: 'b', inline: true },
          ],
          footer: LONG_WORD,
        },
      ],
    },
  },
  'Arabic in a left-to-right app': {
    post: {
      text: 'خبز طازج من الفرن كل صباح.\nأهلاً بكم في المخبز #مخبز',
      title: 'خبز الشتاء',
      media: [],
    },
  },
} satisfies Record<string, Case>;

interface StoryArgs {
  scenario: keyof typeof CASES;
  theme: PreviewTheme;
}

const meta: Meta<StoryArgs> = {
  title: 'Apps/Post/Social Preview Edge Cases',
  args: { scenario: 'Long names', theme: 'light' },
  argTypes: {
    scenario: { control: 'select', options: Object.keys(CASES) },
    theme: { control: 'inline-radio', options: ['light', 'dark'] },
  },
  parameters: {
    a11y: {
      config: {
        rules: [
          { id: 'color-contrast', enabled: false },
          { id: 'landmark-unique', enabled: false },
        ],
      },
    },
  },
};

export default meta;
type Story = StoryObj<StoryArgs>;

function Scenario({ scenario, theme, networks }: StoryArgs & { networks: PreviewNetworkId[] }) {
  const { post, link, width }: Case = CASES[scenario];
  return networks.map((network) => (
    <div key={network} style={{ width }}>
      <SocialPreview post={sample(network, post)} link={link} theme={theme} now={NOW} />
    </div>
  ));
}

/** One awkward post on every network. */
export const OnEveryNetwork: Story = {
  render: (args) => (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,24rem),1fr))] items-start gap-6">
      <Scenario {...args} networks={EVERY_NETWORK.map((post) => post.network)} />
    </div>
  ),
};

/** Every awkward post on the networks that differ most, for one look at them all. */
export const EveryCase: Story = {
  args: { theme: 'dark' },
  render: ({ theme }) => (
    <div className="space-y-8">
      {(Object.keys(CASES) as StoryArgs['scenario'][]).map((scenario) => (
        <section key={scenario} aria-label={scenario} className="space-y-2">
          <h2 className="text-sm font-medium text-muted-foreground">{scenario}</h2>
          <div className="grid items-start gap-6 md:grid-cols-2 xl:grid-cols-4">
            <Scenario
              scenario={scenario}
              theme={theme}
              networks={['twitter', 'linkedin', 'tiktok', 'telegram']}
            />
          </div>
        </section>
      ))}
    </div>
  ),
};
