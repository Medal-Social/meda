// Resolves Meda's colour slots from the shipped stylesheets, the way a browser
// would: tokens.css gives the values per mode, bridge.css the fallback a slot
// takes when nothing sets it.
declare const require: (id: string) => unknown;
declare const __dirname: string;

const fs = require('node:fs') as {
  readFileSync(p: string, enc: string): string;
  readdirSync(p: string, options: { recursive: true }): string[];
};
const path = require('node:path') as { join(...parts: string[]): string };
const read = (file: string) =>
  fs
    .readFileSync(path.join(__dirname, '../../src/styles', file), 'utf8')
    .replace(/(^|\s)\/\*[\s\S]*?\*\//g, '$1');

export type Mode = 'light' | 'dark';
export type Slots = Record<string, string>;
export type Rgba = { r: number; g: number; b: number; a: number };

/** All component code, without stories, tests or comments. */
export function componentSource(only = /./): string {
  const root = path.join(__dirname, '../../src');
  return fs
    .readdirSync(root, { recursive: true })
    .filter((file) => only.test(file) && /\.tsx?$/.test(file) && !/stories|\.test\./.test(file))
    .map((file) => fs.readFileSync(path.join(root, file), 'utf8'))
    .join('\n')
    .replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
}

function declarations(body: string): Slots {
  const out: Slots = {};
  for (const match of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    out[match[1]] = match[2].replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').trim();
  }
  return out;
}

/** Every token tokens.css declares, as `[data-mode]` leaves it. */
export function defaultSlots(mode: Mode): Slots {
  const out: Slots = {};
  for (const match of read('tokens.css').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const dark = match[1].includes('.dark');
    if (!dark || mode === 'dark') Object.assign(out, declarations(match[2]));
  }
  return out;
}

/** Utility name → the expression bridge.css paints it with. */
export function bridgeColors(): Slots {
  const out: Slots = {};
  for (const [name, value] of Object.entries(declarations(read('bridge.css')))) {
    if (name.startsWith('--color-') && !/-\d{2,3}$/.test(name)) out[name.slice(8)] = value;
  }
  return out;
}

function splitTopLevel(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === '(') depth += 1;
    else if (text[i] === ')') depth -= 1;
    else if (text[i] === ',' && depth === 0) {
      parts.push(text.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(text.slice(start).trim());
  return parts;
}

/** Evaluates a colour expression, or returns null when a slot is unset. */
export function evaluate(expression: string, slots: Slots): Rgba | null {
  const value = expression.trim();
  const hex = /^#([0-9a-f]{6})$/i.exec(value);
  if (hex) {
    const n = Number.parseInt(hex[1], 16);
    return { r: Math.floor(n / 65_536), g: Math.floor(n / 256) % 256, b: n % 256, a: 1 };
  }
  const call = /^([a-z-]+)\((.*)\)$/s.exec(value);
  if (call?.[1] === 'var') {
    const [name, ...fallback] = splitTopLevel(call[2]);
    const own = slots[name] === undefined ? null : evaluate(slots[name], slots);
    if (own) return own;
    return fallback.length > 0 ? evaluate(fallback.join(', '), slots) : null;
  }
  if (call?.[1] === 'color-mix') {
    const [, color, other] = splitTopLevel(call[2]);
    const mix = /^(.*) (\d+)%$/s.exec(color);
    if (!mix || other !== 'transparent') throw new Error(`Unsupported color-mix: ${value}`);
    const base = evaluate(mix[1], slots);
    return base && { ...base, a: (base.a * Number(mix[2])) / 100 };
  }
  throw new Error(`Unsupported colour: ${value}`);
}

/** What the utility `bg-<name>` / `text-<name>` paints with these slots. */
export function utilityColor(name: string, slots: Slots): Rgba {
  const expression = bridgeColors()[name];
  if (!expression) throw new Error(`bridge.css maps no --color-${name}`);
  const color = evaluate(expression, slots);
  if (!color) throw new Error(`--color-${name} resolves to nothing`);
  return color;
}

export function over(top: Rgba, bottom: Rgba): Rgba {
  const mix = (a: number, b: number) => a * top.a + b * (1 - top.a);
  return { r: mix(top.r, bottom.r), g: mix(top.g, bottom.g), b: mix(top.b, bottom.b), a: 1 };
}

function luminance({ r, g, b }: Rgba): number {
  const [lr, lg, lb] = [r, g, b].map((channel) => {
    const v = channel / 255;
    return v <= 0.040_45 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

/** WCAG 2 contrast of two opaque colours. */
export function contrast(a: Rgba, b: Rgba): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
