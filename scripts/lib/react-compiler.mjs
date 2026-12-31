// The one place the React Compiler is configured: the build
// (compile-react.mjs) and the guard (check-react-compiler.mjs) both use it.
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { transformSync } from 'oxc-transform-react';
import ts from 'typescript';

export const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const sourceRoot = resolve(packageRoot, 'src');

// `target: '19'` imports `react/compiler-runtime`, which every supported peer
// (react >=19) ships. `panicThreshold: 'none'` leaves a function the compiler
// cannot prove safe exactly as written; the guard keeps that list from growing.
const COMPILER_OPTIONS = {
  target: '19',
  compilationMode: 'infer',
  panicThreshold: 'none',
};

/** Every module the package build emits, as absolute paths (stories and tests are excluded there). */
export function buildSourceFiles() {
  const configPath = resolve(packageRoot, 'tsconfig.build.json');
  const { config, error } = ts.readConfigFile(configPath, ts.sys.readFile);
  if (error) throw new Error(ts.flattenDiagnosticMessageText(error.messageText, '\n'));
  return ts
    .parseJsonConfigFileContent(config, ts.sys, packageRoot)
    .fileNames.filter((file) => !file.endsWith('.d.ts'))
    .map((file) => resolve(file));
}

export function toRelative(file) {
  return relative(packageRoot, file).split(sep).join('/');
}

/**
 * Folders that ship as written. Public booking pages load all of the first two, and the
 * cache checks added two thirds to the booking code (+47 KB gzip together) for
 * screens that are mostly markup and render on a tap. The social previews cache
 * what is slow by hand, and compiled they were 40% larger (44 → 62 KB gzip, every
 * network). check-react-compiler.mjs still covers them.
 */
const UNCOMPILED = ['src/booking/', 'src/primitives/', 'src/social-preview/'];

/** Whether the build ships this source file compiled. */
export function isCompiled(file) {
  const path = toRelative(file);
  return !UNCOMPILED.some((folder) => path.startsWith(folder));
}

/**
 * Print `"…\\"…"` as `'…"…'`. The compiler's printer always uses double quotes,
 * and Tailwind reads class names from the shipped files as plain text: with the
 * backslashes, `[&_svg:not([class*="size-"])]:size-4` is no longer a class it
 * finds.
 */
function preferUnescapedQuotes(code) {
  const file = ts.createSourceFile('a.js', code, ts.ScriptTarget.ES2023, false, ts.ScriptKind.JS);
  const edits = [];
  const visit = (node) => {
    if (ts.isStringLiteral(node)) {
      const start = node.getStart(file);
      const raw = code.slice(start, node.end);
      if (raw.startsWith('"') && raw.includes('\\"')) {
        const body = raw.slice(1, -1).replace(/\\[\s\S]|'/g, (part) => {
          if (part === '\\"') return '"';
          return part === "'" ? "\\'" : part;
        });
        edits.push([start, node.end, `'${body}'`]);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  let result = code;
  for (const [start, end, text] of edits.reverse()) {
    result = result.slice(0, start) + text + result.slice(end);
  }
  return result;
}

/**
 * Run the compiler over one original source file.
 * `jsx: 'preserve'` is for reading the result; `'automatic'` is what ships.
 */
export function compileSource(file, source, jsx) {
  const result = transformSync(file, source, {
    jsx: jsx === 'preserve' ? 'preserve' : { runtime: 'automatic' },
    target: 'es2023',
    reactCompiler: {
      ...COMPILER_OPTIONS,
      reportDiagnostics: true,
      reportCompilationOutcomes: true,
    },
  });
  if (result.fatal) {
    throw new Error(`${toRelative(file)}: ${result.errors.map((e) => e.message).join('\n')}`);
  }
  const outcomes = result.compilationOutcomes ?? [];
  return {
    code: jsx === 'preserve' ? result.code : preferUnescapedQuotes(result.code),
    outcomes,
    compiled: outcomes.filter((outcome) => outcome.kind === 'compiled'),
    skipped: outcomes.filter((outcome) => outcome.kind !== 'compiled'),
  };
}
