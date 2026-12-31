'use client';

import type { ReactNode } from 'react';
import { usePreviewConfig } from '../config.js';
import { isEmptyPost } from '../model/normalize.js';
import type { PreviewPost } from '../types.js';

/**
 * Where the post's text goes: the app's editor when it gave one, else the text
 * if there is any. With `post`, one that is still empty says so.
 */
export function TextSlot({
  editor,
  text,
  post,
  className,
  children,
}: {
  editor: ReactNode;
  text: string;
  /** Networks that show no empty photo frame pass their post. */
  post?: PreviewPost;
  /** The text's own look, so an editor sits where the text did. */
  className?: string;
  children: ReactNode;
}) {
  const { texts } = usePreviewConfig();
  if (editor) return <div className={className}>{editor}</div>;
  if (text.trim()) return children;
  if (!post || !isEmptyPost(post)) return null;
  return (
    <p className={className} data-preview-empty="">
      <span className="text-(--pp-muted)">{texts.thumbnail.noText}</span>
    </p>
  );
}
