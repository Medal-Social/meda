import { describe, expect, it } from 'vitest';
import { buildSourceFiles, isCompiled, toRelative } from '../lib/react-compiler.mjs';

describe('what the build compiles', () => {
  const files = buildSourceFiles();
  const uncompiled = files.filter((file) => !isCompiled(file)).map(toRelative);

  it('leaves out booking, primitives and social-preview, which public pages load', () => {
    expect(uncompiled).toContain('src/booking/time-screen.tsx');
    expect(uncompiled).toContain('src/primitives/button.tsx');
    expect(uncompiled).toContain('src/social-preview/social-preview.tsx');
    expect(
      uncompiled.filter((file) => !/^src\/(booking|primitives|social-preview)\//.test(file))
    ).toEqual([]);
  });

  it('compiles the rest', () => {
    const compiled = files.filter(isCompiled).map(toRelative);
    expect(compiled).toContain('src/shell/icon-rail.tsx');
    expect(compiled).toContain('src/calendar/week-view.tsx');
    expect(compiled).toContain('src/lib/booking-slot-classes.ts');
  });
});
