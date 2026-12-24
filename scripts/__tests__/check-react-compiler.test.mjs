import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { inspect } from '../check-react-compiler.mjs';
import { compileSource, packageRoot } from '../lib/react-compiler.mjs';

const check = (files) =>
  inspect(
    Object.entries(files).map(([name, source]) => [resolve(packageRoot, 'src', name), source])
  );
const frozen = (files) => check(files).frozen.map(({ fn, what }) => `${fn}: ${what}`);

describe('frozen reads', () => {
  it.each([
    ['a default parameter', 'function A({ now = Date.now() }) { return <p>{now}</p>; }'],
    ['an inline read', 'function A({ x }) { return <p>{[x, Date.now()]}</p>; }'],
    [
      'a synchronous callback',
      'function A({ xs }) { return <p>{xs.filter((x) => x > Date.now()).length}</p>; }',
    ],
  ])('finds the clock in %s', (_name, body) => {
    expect(frozen({ 'a.tsx': `export ${body}` })).toEqual(['A: the clock']);
  });

  it('follows a helper into another file, and its omitted default parameter', () => {
    const helper = 'export function isToday(d: Date, now = new Date()) { return +d === +now; }';
    const using = (args) =>
      `import { isToday } from './date.js';
       export function A({ d }: { d: Date }) { const today = isToday(${args}); return today ? <b /> : null; }`;
    expect(frozen({ 'date.ts': helper, 'a.tsx': using('d') })).toEqual(['A: the clock']);
    expect(frozen({ 'date.ts': helper, 'a.tsx': using('d, d') })).toEqual([]);
  });

  it('finds storage, random numbers and reassigned module state', () => {
    expect(
      frozen({
        'a.tsx': `let count = 0;
          export const bump = () => { count += 1; };
          export function A({ k }: { k: string }) { return <p>{localStorage.getItem(k)}</p>; }
          export function B({ k }: { k: string }) { return <p>{[k, Math.random()]}</p>; }
          export function C({ k }: { k: string }) { return <p>{[k, count]}</p>; }`,
      })
    ).toEqual(['A: the global `localStorage`', 'B: a random number', 'C: module state `count`']);
  });

  it('finds a consumer clock method called without `now`', () => {
    const source = (args) =>
      `export function A({ clock, ts, now }: any) { return <p>{clock.dayLabel(${args})}{now}</p>; }`;
    expect(frozen({ 'a.tsx': source('ts') })).toEqual(['A: the clock, by default']);
    expect(frozen({ 'a.tsx': source('ts, now') })).toEqual([]);
  });

  it('leaves alone what runs later, and what a hook reads', () => {
    expect(
      frozen({
        'use-now.ts': 'export function useNow(now?: number) { return now ?? Date.now(); }',
        'a.tsx': `import { useEffect, useState } from 'react';
          import { useNow } from './use-now.js';
          export function A({ log }: { log: (n: number) => void }) {
            const now = useNow();
            const [at] = useState(() => Date.now());
            useEffect(() => log(Date.now()), [log]);
            return <button onClick={() => log(Date.now())}>{now}{at}</button>;
          }`,
      })
    ).toEqual([]);
  });
});

describe('skipped functions', () => {
  it('names the function and says why', () => {
    const { skipped, compiledCount } = check({
      'a.tsx': `import { useRef } from 'react';
        export function Good() { return <p>ok</p>; }
        export const Bad = () => { const r = useRef(0); return <p>{r.current}</p>; };`,
    });
    expect(compiledCount).toBe(1);
    expect(skipped).toEqual([
      { file: 'src/a.tsx', function: 'Bad', reason: 'Cannot access refs during render' },
    ]);
  });
});

describe('compiled output', () => {
  it('keeps `use client` first and class names readable for Tailwind', () => {
    const className = `[&_svg:not([class*="size-"])]:size-4`;
    const { code } = compileSource(
      resolve(packageRoot, 'src/a.tsx'),
      `'use client';\nexport function A() { return <p className='${className}' title="it's">x</p>; }`,
      'automatic'
    );
    expect(code).toMatch(/^['"]use client['"];/);
    expect(code).toContain(className);
    expect(code).toContain(`"it's"`);
  });
});
