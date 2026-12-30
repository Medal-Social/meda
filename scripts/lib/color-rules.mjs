/**
 * Finds colors no theme can change: Tailwind palette steps (`bg-success-100`,
 * `text-white`), ramp variables (`var(--color-brand-600)`) and rgb() literals.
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
const SCRIM = /^bg-black\/\d+$/;
const EXCUSE = /fixed-color-ok: \S/;
const COMMENT_LINE = /^\s*(?:\/\/|\/?\*|\{\/\*)/;

/** Whole files that copy a look from outside meda. */
const EXEMPT = [
  // Each preview copies a social network's own colors.
  /^src\/post-preview\/platforms\//,
  // White on the auth panel's own gradient, which is dark in both modes.
  /^src\/shell\/app-shell-auth\.tsx$/,
];

export function findFixedColors(file, source) {
  if (EXEMPT.some((path) => path.test(file))) return [];
  const violations = [];
  const lines = source.split('\n');
  for (const [index, line] of lines.entries()) {
    if (COMMENT_LINE.test(line)) continue;
    if (EXCUSE.test(line) || EXCUSE.test(lines[index - 1] ?? '')) continue;
    const code = line.replace(/(?<!:)\/\/.*$/, '');
    for (const rule of RULES) {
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
