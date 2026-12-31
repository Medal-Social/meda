import { expect, it } from 'vitest';
import * as Root from '../../../src/index.js';
import * as Subpath from '../../../src/social-preview/index.js';

it('is its own entry: the package root does not carry it, so nothing else gets heavier', () => {
  expect(Subpath.SocialPreview).toBeDefined();
  expect(Root).not.toHaveProperty('SocialPreview');
  expect(Root).not.toHaveProperty('SocialPreviewProvider');
});
