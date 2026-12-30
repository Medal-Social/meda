#!/usr/bin/env node
// Build step: run the React Compiler over the original source and write the
// result over the JavaScript `tsc` emitted.
//
// The compiler has to see the source before any other transform (it reads
// JSX), so this starts from src/, not from dist/. `tsc` still emits every
// `.d.ts` and the JavaScript of each file with nothing to compile, or in a
// folder that ships as written (`isCompiled`).
import { readFile, writeFile } from 'node:fs/promises';
import { relative, resolve } from 'node:path';
import ts from 'typescript';
import {
  buildSourceFiles,
  compileSource,
  isCompiled,
  packageRoot,
  sourceRoot,
} from './lib/react-compiler.mjs';

const distRoot = resolve(packageRoot, 'dist');

/** What importers and bundlers rely on: the leading directives and the exported names. */
function moduleShape(file, code) {
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.ES2023, true, ts.ScriptKind.JS);
  const directives = [];
  for (const statement of source.statements) {
    if (!ts.isExpressionStatement(statement) || !ts.isStringLiteral(statement.expression)) break;
    directives.push(statement.expression.text);
  }
  const exported = [];
  for (const statement of source.statements) {
    if (ts.isExportDeclaration(statement)) {
      const from = statement.moduleSpecifier?.text ?? '';
      if (!statement.exportClause) exported.push(`* from ${from}`);
      else if (ts.isNamedExports(statement.exportClause)) {
        for (const element of statement.exportClause.elements) exported.push(element.name.text);
      } else exported.push(statement.exportClause.name.text);
    } else if (ts.isExportAssignment(statement)) {
      exported.push('default');
    } else if (
      ts.canHaveModifiers(statement) &&
      ts.getModifiers(statement)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
    ) {
      if (ts.isVariableStatement(statement)) {
        for (const { name } of statement.declarationList.declarations)
          exported.push(name.getText());
      } else exported.push(statement.name?.text ?? 'default');
    }
  }
  return JSON.stringify([directives, exported.sort()]);
}

let functions = 0;
let files = 0;
for (const file of buildSourceFiles().filter(isCompiled)) {
  const { code, compiled } = compileSource(file, await readFile(file, 'utf8'), 'automatic');
  if (compiled.length === 0) continue;
  const target = resolve(distRoot, relative(sourceRoot, file).replace(/\.tsx?$/, '.js'));
  const plain = await readFile(target, 'utf8');
  if (moduleShape(target, plain) !== moduleShape(target, code)) {
    throw new Error(`compile-react: ${target} changed its directives or exports when compiled`);
  }
  await writeFile(target, code);
  functions += compiled.length;
  files += 1;
}
if (functions === 0) throw new Error('compile-react: the React Compiler compiled nothing');
console.log(`compile-react: ${functions} functions compiled in ${files} files`);
