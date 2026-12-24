#!/usr/bin/env node
// Guard for the React Compiler step in the package build.
//
// Fails when:
//   - a function the compiler wants to compile is skipped and is not listed in
//     react-compiler-baseline.json (a skip is silent in the build), or an entry
//     in that list no longer applies;
//   - a read the compiler cannot see is frozen in a cache slot
//     (lib/react-compiler-purity.mjs). There is no baseline for these.
//
// Usage: node scripts/check-react-compiler.mjs
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildSourceFiles, compileSource, packageRoot, toRelative } from './lib/react-compiler.mjs';
import { findFrozenReads } from './lib/react-compiler-purity.mjs';

/** The declared name of the function at `start`: `function X`, or `const X = memo(function …`. */
export function functionNameAt(source, start) {
  const own = /^(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s*\*?\s*(\w+)/.exec(
    source.slice(start, start + 200)
  );
  if (own) return own[1];
  const bindings = [...source.slice(0, start).matchAll(/\b(?:const|let|var)\s+(\w+)/g)];
  return bindings.at(-1)?.[1] ?? '(anonymous)';
}

export function inspect(entries) {
  const compiledCode = new Map();
  const skipped = [];
  let compiledCount = 0;
  for (const [file, source] of entries) {
    const result = compileSource(file, source, 'preserve');
    compiledCode.set(file, result.code);
    compiledCount += result.compiled.length;
    for (const { start, reason } of result.skipped) {
      skipped.push({ file: toRelative(file), function: functionNameAt(source, start), reason });
    }
  }
  return { compiledCount, skipped, frozen: findFrozenReads(compiledCode) };
}

const keyOf = (entry) => `${entry.file} ${entry.function}: ${entry.reason}`;

function main() {
  const baselinePath = resolve(packageRoot, 'scripts/react-compiler-baseline.json');
  const baseline = JSON.parse(readFileSync(baselinePath, 'utf8'));
  const { compiledCount, skipped, frozen } = inspect(
    buildSourceFiles().map((file) => [file, readFileSync(file, 'utf8')])
  );

  const known = new Set(baseline.map(keyOf));
  const current = new Set(skipped.map(keyOf));
  const added = [...current].filter((key) => !known.has(key));
  const stale = [...known].filter((key) => !current.has(key));

  for (const key of added) {
    console.error(`react-compiler: newly skipped function\n  ${key}`);
  }
  for (const key of stale) {
    console.error(`react-compiler: baseline entry no longer applies, remove it\n  ${key}`);
  }
  for (const read of frozen) {
    const via = read.from === read.file ? '' : ` (in ${toRelative(read.from)})`;
    console.error(
      `react-compiler: ${toRelative(read.file)} ${read.fn} freezes ${read.what}${via}\n  ${read.snippet}`
    );
  }
  console.log(
    `react-compiler: ${compiledCount} functions compiled, ${skipped.length} skipped, ${frozen.length} frozen reads`
  );
  if (added.length || stale.length || frozen.length) process.exit(1);
}

if (import.meta.main) main();
