'use client';

/**
 * Post text with links, #hashtags and @mentions in the network's link colour.
 * Nothing is clickable: a preview is a picture of the post.
 */

import { memo, useMemo } from 'react';
import { cn } from '../../lib/utils.js';
import { usePreviewConfig } from '../config.js';
import { shortDisplayUrl, tokenizeRichText } from '../model/rich-text.js';
import type { PreviewMentionRange } from '../types.js';

export interface RichTextProps {
  text: string;
  mentions?: readonly PreviewMentionRange[];
  /** `short`: links print as X prints them (`example.com/blog/a-very-l…`). */
  links?: 'full' | 'short';
  /** Classes for links, tags and mentions (default: the network link colour). */
  tagClassName?: string;
}

export const RichText = memo(function RichText({
  text,
  mentions,
  links = 'full',
  tagClassName,
}: RichTextProps) {
  const { rules } = usePreviewConfig();
  const { findLinks } = rules;
  const tokens = useMemo(
    () => tokenizeRichText(text, mentions, findLinks),
    [text, mentions, findLinks]
  );
  const tagClass = cn('text-(--pp-link)', tagClassName);
  return (
    <>
      {tokens.map((token, index) => {
        // Tokens are a pure function of the text: index keys are stable.
        const key = `${index}:${token.type}`;
        switch (token.type) {
          case 'text':
            return <span key={key}>{token.value}</span>;
          case 'url':
            return (
              <span key={key} className={tagClass} data-rich="url">
                {links === 'short' ? shortDisplayUrl(token.value) : token.value}
              </span>
            );
          default:
            return (
              <span key={key} className={tagClass} data-rich={token.type}>
                {token.value}
              </span>
            );
        }
      })}
    </>
  );
});
