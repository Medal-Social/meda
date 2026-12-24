import { existsSync } from 'node:fs';
import { relative, resolve } from 'node:path';

/**
 * Vite plugin: resolve every module under src/ to the file the build made from
 * it, so a test that imports `src/shell/icon-rail.js` runs
 * `dist/shell/icon-rail.js`. A file the build does not emit (a story, a
 * fixture) stays in src/, and what it imports is resolved the same way.
 */
export function distSourcePlugin(packageRoot) {
  const src = resolve(packageRoot, 'src');
  const dist = resolve(packageRoot, 'dist');
  return {
    name: 'meda:src-to-dist',
    enforce: 'pre',
    async resolveId(source, importer, options) {
      const found = await this.resolve(source, importer, { ...options, skipSelf: true });
      if (!found) return null;
      const [file, query] = found.id.split('?');
      if (query || !file.startsWith(`${src}/`) || !/\.tsx?$/.test(file)) return found;
      const built = resolve(dist, relative(src, file).replace(/\.tsx?$/, '.js'));
      return existsSync(built) ? built : found;
    },
  };
}
