/**
 * Finds colors no theme can change: Tailwind palette steps (`bg-success-100`,
 * `text-white`), ramp variables (`var(--color-brand-600)`) and written-out colors
 * (`#10b981`, `rgb()`, `oklch()`, …).
 *
 * A component paints with slots instead (`bg-success-soft`, `text-success-text`,
 * `bg-fill`, …; see src/styles/bridge.css). Where a fixed color is right, say why
 * on the line or on the one above it: `fixed-color-ok: <reason>`.
 */

const PALETTE =
  'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|brand|error|info|success|warning|surface';
const COLOR_UTILITY =
  'bg|text|border|border-[trblxyse]|ring|ring-offset|outline|fill|stroke|from|via|to|decoration|divide|accent|caret|shadow|placeholder';

const RULES = [
  // `(?<![\w-])` keeps `text-sm` and `shadow-lg` out: the palette must follow the
  // utility directly. `bg-black/40` is a scrim, the same over every theme.
  new RegExp(
    `(?<![\\w-])(?:${COLOR_UTILITY})-(?:(?:${PALETTE})-\\d{2,3}|white|black)(?:\\/\\d+)?(?![\\w-])`,
    'g'
  ),
  // As the fallback of another variable (`var(--fill,var(--color-brand-600))`) it
  // only shows while no theme sets that slot.
  new RegExp(`(?<!var\\(--[\\w-]+,[\\s_]*)var\\(--color-(?:${PALETTE})-[\\w-]+`, 'g'),
  /rgba?\(\s*(?!0[,\s_]+0[,\s_]+0\b)\d[^)]*/g,
];
/** Colors written out: `bg-[#10b981]`, `oklch(0.6 0.1 160)`. */
const LITERAL =
  /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})\b|\b(?:hsla?|hwb|oklch|oklab|lch|lab)\(\s*[\d.][^)]*/gi;
const SCRIM = /^bg-black\/\d+$/;
const EXCUSE = /fixed-color-ok: \S/;
const COMMENT_LINE = /^\s*(?:\/\/|\/?\*|\{\/\*)/;

/** Whole files that copy a look from outside meda. */
const EXEMPT = [
  // Each preview copies a social network's own colors.
  /^src\/post-preview\/platforms\//,
  /^src\/social-preview\/(?:networks\/|shared\/|theme\.ts$)/,
  // White on the auth panel's own gradient, which is dark in both modes.
  /^src\/shell\/app-shell-auth\.tsx$/,
];

/** Files where a written-out color is data, not meda's own paint. Classes still count. */
const COLOR_IS_DATA = [
  // The colors of an email, which reads no CSS variables, and the inputs that pick them.
  /^src\/email-builder\/(?:block-registry|render-to-email-html)\.ts$/,
  /^src\/email-builder\/property-editors\/(?:_shared|columns-editor)\.tsx$/,
  // Logos, and the brand color of each social network.
  /^src\/auth\/auth-provider-button\.tsx$/,
  /^src\/brand\/medal-social-mark\.tsx$/,
  /^src\/post-preview\/internal\/platform-meta\.ts$/,
  // Defaults for the canvas, used when the host's color cannot be read.
  /^src\/voice\/voice-orb\.tsx$/,
];

export function findFixedColors(file, source) {
  if (EXEMPT.some((path) => path.test(file))) return [];
  const violations = [];
  const rules = COLOR_IS_DATA.some((path) => path.test(file)) ? RULES : [...RULES, LITERAL];
  const lines = source.split('\n');
  for (const [index, line] of lines.entries()) {
    if (COMMENT_LINE.test(line)) continue;
    const above = lines[index - 1] ?? '';
    if (EXCUSE.test(line) || (COMMENT_LINE.test(above) && EXCUSE.test(above))) continue;
    const code = line.replace(/(?<!:)\/\/.*$/, '');
    for (const rule of rules) {
      for (const match of code.matchAll(rule)) {
        if (SCRIM.test(match[0])) continue;
        violations.push({
          file,
          line: index + 1,
          col: match.index + 1,
          kind: 'fixed-color',
          match: match[0],
        });
      }
    }
  }
  return violations;
}
