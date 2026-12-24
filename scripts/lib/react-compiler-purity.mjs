// Finds reads the React Compiler has frozen, in the compiler's own output.
//
// A compiled function keeps each value in a cache slot:
//
//   if ($[0] !== date) { t0 = isToday(date); $[0] = date; $[1] = t0; }
//
// Whatever runs inside that block runs again only when a listed input changes.
// A read the compiler cannot see as an input (the clock, a random number,
// storage, the DOM, reassigned module state) therefore keeps its first value.
// The fix is to make it an input: read it through a hook (`useNow`,
// `useSyncExternalStore`), which the compiler calls on every render.
//
// What counts as running inside a slot: its own code, a function invoked on
// the spot, a callback handed to a synchronous array method, a callback a
// called helper itself calls, and the body (and omitted default parameters) of
// any function in src/ it calls, followed across files. An event handler or an
// effect created in a slot runs later, so its body is not part of the slot.
import { resolve } from 'node:path';
import ts from 'typescript';

const SYNC_CALLBACK_METHODS = new Set([
  'every',
  'filter',
  'find',
  'findIndex',
  'findLast',
  'findLastIndex',
  'flatMap',
  'forEach',
  'from',
  'map',
  'reduce',
  'reduceRight',
  'replace',
  'replaceAll',
  'some',
  'sort',
  'toSorted',
]);

const IMPURE_GLOBAL_CALLS = {
  Date: new Set(['now']),
  Math: new Set(['random']),
  performance: new Set(['now']),
  crypto: new Set(['randomUUID', 'getRandomValues']),
};

const IMPURE_GLOBALS = new Set([
  'document',
  'getComputedStyle',
  'getSelection',
  'history',
  'innerHeight',
  'innerWidth',
  'localStorage',
  'location',
  'matchMedia',
  'navigator',
  'screen',
  'sessionStorage',
  'window',
]);

const DOM_READ_METHODS = new Set([
  'getAttribute',
  'getBoundingClientRect',
  'getClientRects',
  'matches',
  'querySelector',
  'querySelectorAll',
]);

// `BookingClock` (src/booking/format.ts) is written by the consumer. These
// methods take an optional `now` and read the clock when it is left out.
const OPTIONAL_NOW_METHODS = new Map([
  ['dayChip', 1],
  ['dayLabel', 1],
  ['when', 1],
]);

const MUTATING_METHODS = new Set([
  'add',
  'clear',
  'delete',
  'pop',
  'push',
  'set',
  'shift',
  'splice',
  'unshift',
]);

const isFunctionNode = (node) =>
  ts.isFunctionDeclaration(node) ||
  ts.isFunctionExpression(node) ||
  ts.isArrowFunction(node) ||
  ts.isMethodDeclaration(node);

function unwrap(node) {
  let current = node;
  while (ts.isParenthesizedExpression(current) || ts.isAsExpression(current)) {
    current = current.expression;
  }
  return current;
}

/** Whether an expression reads the compiler's cache array: `$[n]`. */
function readsCache(node) {
  if (
    ts.isElementAccessExpression(node) &&
    ts.isIdentifier(node.expression) &&
    node.expression.text === '$'
  ) {
    return true;
  }
  return ts.forEachChild(node, (child) => readsCache(child) || undefined) === true;
}

/** A program over the compiled text, under the original file names. Only relative imports resolve. */
function createCompiledProgram(files) {
  const options = {
    allowJs: true,
    jsx: ts.JsxEmit.Preserve,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    noLib: true,
    target: ts.ScriptTarget.ES2023,
    types: [],
  };
  const sources = new Map();
  for (const [file, code] of files) {
    sources.set(
      file,
      ts.createSourceFile(file, code, ts.ScriptTarget.ES2023, true, ts.ScriptKind.TSX)
    );
  }
  const resolveRelative = (name, from) => {
    if (!name.startsWith('.')) return undefined;
    const base = resolve(from, '..', name).replace(/\.jsx?$/, '');
    for (const candidate of [
      `${base}.ts`,
      `${base}.tsx`,
      `${base}/index.ts`,
      `${base}/index.tsx`,
    ]) {
      if (sources.has(candidate)) {
        const extension = candidate.endsWith('.tsx') ? ts.Extension.Tsx : ts.Extension.Ts;
        return { resolvedFileName: candidate, extension, isExternalLibraryImport: false };
      }
    }
    return undefined;
  };
  return ts.createProgram([...sources.keys()], options, {
    fileExists: (file) => sources.has(file),
    readFile: (file) => sources.get(file)?.text,
    getSourceFile: (file) => sources.get(file),
    getDefaultLibFileName: () => 'lib.d.ts',
    getCurrentDirectory: () => '/',
    getCanonicalFileName: (file) => file,
    useCaseSensitiveFileNames: () => true,
    getNewLine: () => '\n',
    writeFile: () => undefined,
    resolveModuleNameLiterals: (literals, from) =>
      literals.map((literal) => ({ resolvedModule: resolveRelative(literal.text, from) })),
  });
}

/**
 * Every frozen read in `files`, a `Map` of absolute path to compiled code
 * (JSX preserved): `{ file, fn, what, snippet }[]`.
 */
export function findFrozenReads(files) {
  const program = createCompiledProgram(files);
  const checker = program.getTypeChecker();
  const sourceFiles = program.getSourceFiles();

  const symbolOf = (identifier) => {
    let symbol = checker.getSymbolAtLocation(identifier);
    if (symbol && symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol);
    return symbol?.declarations?.length ? symbol : undefined;
  };

  // Values assigned to a name after its declaration (`let t1; … t1 = () => …`),
  // and module-level bindings that something reassigns or mutates.
  const assigned = new Map();
  const mutatedModuleState = new Set();
  const isModuleVariable = (symbol) => {
    const declaration = symbol.valueDeclaration;
    return (
      declaration !== undefined &&
      ts.isVariableDeclaration(declaration) &&
      ts.isSourceFile(declaration.parent.parent.parent)
    );
  };
  const noteMutation = (target) => {
    let root = unwrap(target);
    while (ts.isPropertyAccessExpression(root) || ts.isElementAccessExpression(root)) {
      // `Component.displayName = …` names a component; it is not state.
      if (ts.isPropertyAccessExpression(root) && root.name.text === 'displayName') return;
      root = unwrap(root.expression);
    }
    if (!ts.isIdentifier(root)) return;
    const symbol = symbolOf(root);
    if (symbol && isModuleVariable(symbol)) mutatedModuleState.add(symbol);
  };
  const index = (node) => {
    if (
      ts.isBinaryExpression(node) &&
      node.operatorToken.kind >= ts.SyntaxKind.FirstAssignment &&
      node.operatorToken.kind <= ts.SyntaxKind.LastAssignment
    ) {
      noteMutation(node.left);
      if (ts.isIdentifier(node.left)) {
        const symbol = symbolOf(node.left);
        if (symbol) assigned.set(symbol, [...(assigned.get(symbol) ?? []), node.right]);
      }
    } else if (
      (ts.isPrefixUnaryExpression(node) || ts.isPostfixUnaryExpression(node)) &&
      (node.operator === ts.SyntaxKind.PlusPlusToken ||
        node.operator === ts.SyntaxKind.MinusMinusToken)
    ) {
      noteMutation(node.operand);
    } else if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      MUTATING_METHODS.has(node.expression.name.text)
    ) {
      noteMutation(node.expression.expression);
    }
    ts.forEachChild(node, index);
  };
  for (const file of sourceFiles) index(file);

  /** The functions an expression may hold, through aliases, slots and conditionals. */
  const functionsOf = (expression, depth = 0) => {
    const node = unwrap(expression);
    if (depth > 6) return [];
    if (isFunctionNode(node)) return [node];
    if (ts.isConditionalExpression(node)) {
      return [...functionsOf(node.whenTrue, depth + 1), ...functionsOf(node.whenFalse, depth + 1)];
    }
    if (!ts.isIdentifier(node)) return [];
    const symbol = symbolOf(node);
    if (!symbol) return [];
    const found = [];
    for (const declaration of symbol.declarations) {
      if (ts.isFunctionDeclaration(declaration)) found.push(declaration);
      else if (ts.isVariableDeclaration(declaration) && declaration.initializer) {
        found.push(...functionsOf(declaration.initializer, depth + 1));
      }
    }
    for (const value of assigned.get(symbol) ?? []) found.push(...functionsOf(value, depth + 1));
    return found;
  };

  const isStateSetter = (identifier) => {
    const declaration = symbolOf(identifier)?.valueDeclaration;
    if (!declaration || !ts.isBindingElement(declaration)) return false;
    const pattern = declaration.parent;
    if (!ts.isArrayBindingPattern(pattern) || pattern.elements[1] !== declaration) return false;
    const init = pattern.parent.initializer;
    if (!init || !ts.isCallExpression(init)) return false;
    const callee = ts.isPropertyAccessExpression(init.expression)
      ? init.expression.name
      : init.expression;
    return ts.isIdentifier(callee) && /^use(State|Reducer)$/.test(callee.text);
  };

  /** What this node itself reads, or null. */
  const describe = (node) => {
    if (ts.isNewExpression(node)) {
      return ts.isIdentifier(node.expression) &&
        node.expression.text === 'Date' &&
        !node.arguments?.length
        ? 'the clock'
        : null;
    }
    if (ts.isCallExpression(node)) {
      const callee = node.expression;
      if (ts.isIdentifier(callee) && isStateSetter(callee)) return 'a state change';
      if (!ts.isPropertyAccessExpression(callee)) return null;
      const method = callee.name.text;
      if (
        ts.isIdentifier(callee.expression) &&
        IMPURE_GLOBAL_CALLS[callee.expression.text]?.has(method)
      ) {
        return /^(Date|performance)$/.test(callee.expression.text)
          ? 'the clock'
          : 'a random number';
      }
      if (DOM_READ_METHODS.has(method)) return 'the DOM';
      if (OPTIONAL_NOW_METHODS.has(method)) {
        return node.arguments.length <= OPTIONAL_NOW_METHODS.get(method)
          ? 'the clock, by default'
          : null;
      }
      return null;
    }
    if (ts.isIdentifier(node)) {
      const parent = node.parent;
      if (
        (ts.isPropertyAccessExpression(parent) && parent.name === node) ||
        (ts.isPropertyAssignment(parent) && parent.name === node) ||
        ts.isBindingElement(parent) ||
        ts.isJsxAttribute(parent) ||
        ts.isTypeOfExpression(parent)
      ) {
        return null;
      }
      // `document.body` and `document.documentElement` are the same object for good.
      if (
        node.text === 'document' &&
        ts.isPropertyAccessExpression(parent) &&
        /^(body|documentElement)$/.test(parent.name.text) &&
        !ts.isPropertyAccessExpression(parent.parent)
      ) {
        return null;
      }
      const symbol = symbolOf(node);
      if (!symbol) return IMPURE_GLOBALS.has(node.text) ? `the global \`${node.text}\`` : null;
      const isWrite =
        ts.isBinaryExpression(parent) &&
        parent.left === node &&
        parent.operatorToken.kind === ts.SyntaxKind.EqualsToken;
      return mutatedModuleState.has(symbol) && !isWrite ? `module state \`${node.text}\`` : null;
    }
    return null;
  };

  /** Visit everything that runs while `root` runs; `onRead(node, what)` for each hidden read. */
  const walk = (root, onRead) => {
    const active = new Set();
    const enter = (fn, call) => {
      if (active.has(fn)) return;
      active.add(fn);
      fn.parameters.forEach((parameter, position) => {
        const omitted = call !== null && position >= call.arguments.length;
        if (parameter.initializer && omitted) visit(parameter.initializer);
      });
      if (fn.body) visit(fn.body);
      active.delete(fn);
    };
    /** Whether `fn` calls its parameter at `position` while it runs. */
    const callsParameter = (fn, position) => {
      const name = fn.parameters[position]?.name;
      if (!name || !ts.isIdentifier(name) || !fn.body) return false;
      const target = symbolOf(name);
      const search = (node) => {
        if (isFunctionNode(node)) return undefined;
        if (
          ts.isCallExpression(node) &&
          ts.isIdentifier(node.expression) &&
          symbolOf(node.expression) === target
        ) {
          return true;
        }
        return ts.forEachChild(node, search);
      };
      return search(fn.body) === true;
    };
    const visit = (node) => {
      if (isFunctionNode(node) || ts.isClassLike(node)) return;
      const what = describe(node);
      if (what) onRead(node, what);
      if (ts.isCallExpression(node)) {
        const callee = unwrap(node.expression);
        const targets = functionsOf(callee);
        for (const fn of targets) enter(fn, node);
        const syncMethod =
          ts.isPropertyAccessExpression(callee) && SYNC_CALLBACK_METHODS.has(callee.name.text);
        node.arguments.forEach((argument, position) => {
          if (!syncMethod && !targets.some((fn) => callsParameter(fn, position))) return;
          for (const fn of functionsOf(argument)) enter(fn, null);
        });
      }
      ts.forEachChild(node, visit);
    };
    visit(root);
  };

  const ownerName = (node) => {
    for (let current = node.parent; current; current = current.parent) {
      if (!isFunctionNode(current)) continue;
      if (current.name && ts.isIdentifier(current.name)) return current.name.text;
      for (let up = current.parent; up && !ts.isStatement(up); up = up.parent) {
        if (ts.isVariableDeclaration(up) && ts.isIdentifier(up.name)) return up.name.text;
      }
    }
    return '(anonymous)';
  };

  const found = new Map();
  const visitSlots = (node) => {
    if (ts.isIfStatement(node) && readsCache(node.expression)) {
      const file = node.getSourceFile().fileName;
      const fn = ownerName(node);
      walk(node.thenStatement, (read, what) => {
        const snippet = read.getText().replace(/\s+/g, ' ').slice(0, 80);
        const from = read.getSourceFile().fileName;
        const key = `${file}:${fn}:${what}:${from}:${read.pos}`;
        if (!found.has(key)) found.set(key, { file, fn, what, snippet, from });
      });
    }
    ts.forEachChild(node, visitSlots);
  };
  for (const file of sourceFiles) visitSlots(file);
  return [...found.values()];
}
