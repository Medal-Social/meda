'use client';

/**
 * A caption folded where its network folds it (`text.seeMore` in the network
 * rules): cut at the character count and hard line breaks with an inline
 * «…more», and — for a network that folds by lines — clamped visually to
 * those lines with the same control when the wrapped text overflows. The
 * control is real: it opens the whole text, as the feed's own does.
 */

import { memo, type ReactNode, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { usePreviewConfig } from '../config.js';
import { cutForSeeMore } from '../model/truncate.js';
import type { SocialPreviewTexts } from '../texts.js';
import type { PreviewMentionRange, PreviewNetworkId } from '../types.js';
import { RichText } from './rich-text.js';

/** Each network's own words for the fold. */
function moreLabel(network: PreviewNetworkId, texts: SocialPreviewTexts): string {
  switch (network) {
    case 'twitter':
      return texts.fold.showMore;
    case 'facebook':
      return texts.fold.seeMore;
    default:
      return texts.fold.more;
  }
}

export interface SeeMoreTextProps {
  network: PreviewNetworkId;
  text: string;
  mentions?: readonly PreviewMentionRange[];
  links?: 'full' | 'short';
  /** Inline content before the text (Instagram's bold handle). */
  prefix?: ReactNode;
  /** Override the rules' cut-off (a Reel overlay folds at one line). */
  lines?: number;
  className?: string;
}

export const SeeMoreText = memo(function SeeMoreText({
  network,
  text,
  mentions,
  links,
  prefix,
  lines,
  className,
}: SeeMoreTextProps) {
  const { rules, texts } = usePreviewConfig();
  const [expanded, setExpanded] = useState(false);
  const [overflowing, setOverflowing] = useState(false);
  const ref = useRef<HTMLParagraphElement>(null);

  const textRules = rules.networks[network]?.text;
  const rule = textRules?.seeMore ?? null;
  const weighted = textRules?.counting === 'x-weighted' ? rules : undefined;
  const cutChars = rule?.chars;
  const cutLines = lines ?? rule?.lines;
  const folds = cutChars !== undefined || cutLines !== undefined;
  const cut = useMemo(
    () =>
      cutForSeeMore(
        text,
        expanded || !folds ? null : { chars: cutChars, lines: cutLines },
        weighted
      ),
    [text, expanded, folds, cutChars, cutLines, weighted]
  );
  const clampLines = !expanded && !cut.truncated ? cutLines : undefined;

  // A paragraph that wraps past its line budget is clamped by CSS; only a
  // measurement can tell whether it actually overflowed. It re-measures when
  // the text changes too: a clamped paragraph keeps its height as words are
  // typed past the fold, so no resize would report it.
  const visibleText = cut.visible;
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || clampLines === undefined || visibleText === '') {
      setOverflowing(false);
      return;
    }
    const measure = () => setOverflowing(element.scrollHeight > element.clientHeight + 1);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [clampLines, visibleText]);

  const more = (
    <button
      type="button"
      onClick={() => {
        setExpanded(true);
        // The button goes away: keep a keyboard reader at the text it opened.
        ref.current?.focus({ preventScroll: true });
      }}
      className="cursor-pointer text-(--pp-muted) hover:underline focus-visible:underline focus-visible:outline-hidden"
      data-see-more=""
    >
      {moreLabel(network, texts)}
    </button>
  );

  return (
    <div className={className} data-see-more-state={expanded ? 'expanded' : 'folded'}>
      <p
        ref={ref}
        tabIndex={-1}
        className="break-words whitespace-pre-wrap outline-hidden"
        style={
          clampLines !== undefined
            ? {
                display: '-webkit-box',
                WebkitBoxOrient: 'vertical',
                WebkitLineClamp: clampLines,
                overflow: 'hidden',
              }
            : undefined
        }
        dir="auto"
        data-preview-text=""
      >
        {prefix}
        <RichText text={cut.visible} mentions={mentions} links={links} />
        {cut.truncated ? (
          <>
            <span aria-hidden="true">… </span>
            {more}
          </>
        ) : null}
      </p>
      {!cut.truncated && overflowing ? <div className="mt-0.5">{more}</div> : null}
    </div>
  );
});
