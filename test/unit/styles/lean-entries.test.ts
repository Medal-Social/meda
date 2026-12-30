import { describe, expect, it } from 'vitest';

// Node runtime APIs without pulling in @types/node (see theme.test.ts).
declare const require: (id: string) => unknown;
declare const __dirname: string;

const fs = require('node:fs') as {
  readFileSync(p: string, enc: string): string;
  existsSync(p: string): boolean;
  readdirSync(p: string, opts: { recursive: true }): string[];
};
const path = require('node:path') as { join(...parts: string[]): string };

const root = path.join(__dirname, '../../..');
const stylesDir = path.join(root, 'src/styles');
const read = (file: string) => fs.readFileSync(path.join(stylesDir, file), 'utf8');
// Strip comments so prose that mentions `@source` / xyflow doesn't count. A
// comment must open at line start or after whitespace, so glob strings such
// as "../**/*.js" are left alone.
const code = (file: string) => read(file).replace(/(^|\s)\/\*[\s\S]*?\*\//g, '$1');

const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')) as {
  exports: Record<string, { default?: string } | string>;
};
const exportTarget = (key: string) => {
  const entry = pkg.exports[key];
  return typeof entry === 'string' ? entry : entry?.default;
};

const sourcesOf = (file: string) =>
  [...code(file).matchAll(/@source\s+(not\s+)?["']([^"']+)["']/g)]
    .filter((m) => !m[1])
    .map((m) => m[2]);
/** The `lib/` modules a folder imports that hold Tailwind classes. */
function libModulesWithClasses(folder: string) {
  const dir = path.join(root, 'src', folder);
  const imported = new Set(
    fs
      .readdirSync(dir, { recursive: true })
      .filter((name) => /\.tsx?$/.test(name) && !name.includes('.test.'))
      .flatMap((name) => [
        ...fs
          .readFileSync(path.join(dir, name), 'utf8')
          .matchAll(/from '(?:\.\.\/)+lib\/([\w-]+)/g),
      ])
      .map((m) => m[1])
  );
  return [...imported].filter((name) => {
    const file = ['ts', 'tsx']
      .map((ext) => path.join(root, `src/lib/${name}.${ext}`))
      .find((candidate) => fs.existsSync(candidate));
    return (
      file && /['"`\s](?:bg|text|border|ring|shadow)-[[\w]/.test(fs.readFileSync(file, 'utf8'))
    );
  });
}
const SLOT_CLASSES = '../lib/slot-classes.js';

describe('lean stylesheet entry points', () => {
  // Tailwind only generates the classes it finds in a scanned file: a component
  // that takes its classes from `lib/` loses them on a site that loads the lean
  // sheet, while theme.css (and Storybook) scans everything and looks right.
  it.each([
    ['primitives.css', 'primitives'],
    ['booking.css', 'booking'],
    ['calendar.css', 'calendar'],
    ['workflow-builder.css', 'workflow-builder'],
  ])('%s scans every lib module that holds classes for its components', (file, folder) => {
    const withClasses = libModulesWithClasses(folder);
    expect(withClasses).toContain('slot-classes');
    expect(sourcesOf(file)).toEqual(
      expect.arrayContaining(withClasses.map((name) => `../lib/${name}.js`))
    );
  });

  it('base.css = tokens + bridge + base layer, without scanning components or xyflow', () => {
    const base = code('base.css');
    expect(base).toMatch(/@import\s+["']\.\/tokens\.css["']/);
    expect(base).toMatch(/@import\s+["']\.\/bridge\.css["']/);
    expect(base).toContain('@layer base');
    expect(base).not.toContain('@source');
    expect(base).not.toContain('@xyflow');
  });

  it('bridge.css declares the dark variant and theme mappings but no token values', () => {
    const bridge = code('bridge.css');
    expect(bridge).toContain('@custom-variant dark');
    expect(bridge).toContain('--color-primary: var(--primary);');
    expect(bridge).not.toContain('@import');
    expect(bridge).not.toContain('@source');
    // Fonts stay in base.css so bring-your-own-token sites keep their font.
    expect(bridge).not.toContain('--font-sans');
  });

  it('keeps the classes of the marketing sections in their folder, which sites scan themselves', () => {
    expect(libModulesWithClasses('marketing')).toEqual([]);
  });

  it('calendar.css scans only the calendar output', () => {
    expect(sourcesOf('calendar.css')).toEqual(['../calendar/**/*.js', SLOT_CLASSES]);
  });

  it('booking.css scans only the booking screens output', () => {
    expect(sourcesOf('booking.css')).toEqual([
      '../booking/**/*.js',
      SLOT_CLASSES,
      '../lib/booking-slot-classes.js',
    ]);
    expect(code('booking.css')).not.toContain('@import');
    expect(exportTarget('./booking/styles.css')).toBe('./dist/styles/booking.css');
  });

  it('primitives.css scans the primitives output and excludes MarkdownView', () => {
    const css = code('primitives.css');
    expect(css).toMatch(/@source\s+["']\.\.\/primitives\/\*\.js["']/);
    expect(css).toMatch(/@source\s+not\s+["']\.\.\/primitives\/markdown-view\*\.js["']/);
    expect(css).not.toContain('**');
  });

  it('workflow-builder.css owns the xyflow stylesheet and scans only workflow output', () => {
    const css = code('workflow-builder.css');
    expect(css).toMatch(/@import\s+["']@xyflow\/react\/dist\/style\.css["']/);
    expect(sourcesOf('workflow-builder.css')).toEqual([
      '../workflow-builder/**/*.js',
      SLOT_CLASSES,
    ]);
  });

  it('keeps xyflow CSS out of every lean entry except workflow-builder.css', () => {
    for (const file of [
      'base.css',
      'bridge.css',
      'tokens.css',
      'calendar.css',
      'primitives.css',
      'booking.css',
    ]) {
      expect(code(file)).not.toContain('@xyflow');
    }
  });

  it('theme.css stays batteries-included (base + full component scan)', () => {
    const theme = code('theme.css');
    expect(theme).toMatch(/@import\s+["']\.\/base\.css["']/);
    expect(theme).toMatch(/@source\s+["']\.\.\/\*\*\/\*\.js["']/);
    // Backward compat: styles.css consumers still receive xyflow's CSS.
    expect(theme).toMatch(/@import\s+["']\.\/workflow-builder\.css["']/);
  });

  it.each([
    ['./styles.css', 'theme.css'],
    ['./styles', 'theme.css'],
    ['./styles/tokens', 'tokens.css'],
    ['./styles/tokens.css', 'tokens.css'],
    ['./styles/bridge.css', 'bridge.css'],
    ['./styles/base.css', 'base.css'],
    ['./calendar/styles.css', 'calendar.css'],
    ['./primitives/styles.css', 'primitives.css'],
    ['./workflow-builder/styles.css', 'workflow-builder.css'],
  ])('exports %s -> dist/styles/%s with a matching source file', (key, file) => {
    expect(exportTarget(key)).toBe(`./dist/styles/${file}`);
    expect(fs.existsSync(path.join(stylesDir, file))).toBe(true);
  });
});
