import { beforeEach, describe, expect, it } from 'vitest';
import { createMedaThemeCss, defineMedaTheme } from '../../../src/theme/theme-bridge.js';

declare const require: (id: string) => unknown;
declare const __dirname: string;
const fs = require('node:fs') as { readFileSync(p: string, enc: string): string };
const path = require('node:path') as { join(...parts: string[]): string };
const css = (file: string) =>
  fs
    .readFileSync(path.join(__dirname, '../../../src/styles', file), 'utf8')
    .replace(/(^|\s)\/\*[\s\S]*?\*\//g, '$1');

const darkSelectors = (source: string) =>
  [...source.matchAll(/([^{}]*\.dark[^{}]*)\{/g)].map((match) => match[1].trim());
const variant =
  /@custom-variant dark \(\s*&(:is\([\s\S]*?\))\s*\);/.exec(css('bridge.css'))?.[1] ?? '';

/** [attributes on <html>, is it dark?] */
const CASES: [attributes: Record<string, string>, dark: boolean][] = [
  [{}, false],
  [{ class: 'dark' }, true],
  [{ 'data-mode': 'dark' }, true],
  // The signal Meda had before `data-mode`: it stays.
  [{ 'data-theme': 'dark' }, true],
  [{ 'data-theme': 'light' }, false],
  // A theme's name says nothing about the mode.
  [{ 'data-theme': 'forest' }, false],
  [{ 'data-theme': 'forest', class: 'dark' }, true],
  [{ 'data-theme': 'forest', 'data-mode': 'dark' }, true],
  [{ 'data-theme': 'forest', 'data-mode': 'light' }, false],
  // With `data-mode` there, `data-theme` is only a name, whatever it says.
  [{ 'data-theme': 'dark', 'data-mode': 'light' }, false],
];

describe('dark mode and the theme name are separate signals', () => {
  const root = document.documentElement;
  const child = document.createElement('p');

  beforeEach(() => {
    for (const { name } of [...root.attributes]) root.removeAttribute(name);
    document.body.replaceChildren(child);
  });

  it.each(CASES)('%o → dark: %s', (attributes, dark) => {
    for (const [name, value] of Object.entries(attributes)) root.setAttribute(name, value);
    const selectors = [...darkSelectors(css('tokens.css')), ...darkSelectors(css('base.css'))];
    expect(selectors).toHaveLength(3);
    for (const selector of selectors) expect(root.matches(selector), selector).toBe(dark);
    expect(child.matches(variant)).toBe(dark);

    root.setAttribute('data-meda-app', 'auto');
    const [, themed] = createMedaThemeCss(
      defineMedaTheme({ appId: 'auto', colors: { card: '#ffffff' } })
    ).split('\n\n');
    expect(root.matches(themed.slice(0, themed.indexOf('{')).trim())).toBe(dark);
  });
});
