'use client';

/**
 * A caption folded where its network folds it (`text.seeMore` in the network
 * rules): cut at the character count and hard line breaks with an inline
 * «…more», and — for a network that folds by lines — clamped visually to
 * those lines with the same control when the wrapped text overflows. The
 * control is real: it opens the whole text, as the feed's own does.
 */

import { memo, type ReactNode, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cn } from '../../lib/utils.js';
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
  /** The text lies over a picture: opened, it scrolls instead of growing past the frame. */
  overlay?: boolean;
}

export const SeeMoreText = memo(function SeeMoreText({
  network,
  text,
  mentions,
  links,
  prefix,
  lines,
  className,
  overlay = false,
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
  const clampLines = expanded ? undefined : cutLines;
  // Text cut by characters can still wrap past the line budget. Then the control
  // stands under the clamped lines, not inside them where it would be hidden.
  const inlineMore = cut.truncated && !overflowing;

  // A paragraph that wraps past its line budget is clamped by CSS; only a
  // measurement can tell whether it actually overflowed. It re-measures when
  // the text changes too: a clamped paragraph keeps its height as words are
  // typed past the fold, so no resize would report it. The same goes for the
  // «… more» that appears after an unchanged text once a line is added below it.
  const visibleText = cut.visible;
  const { truncated } = cut;
  // biome-ignore lint/correctness/useExhaustiveDependencies: `truncated` changes what is measured, not how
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
  }, [clampLines, visibleText, truncated]);

  const more = (
    <button
      type="button"
      onClick={() => {
        setExpanded(true);
        // The button goes away: keep a keyboard reader at the text it opened.
        ref.current?.focus({ preventScroll: true });
      }}
      // Over a video only the control itself takes the pointer: the player's buttons lie under the text.
      className="pointer-events-auto cursor-pointer text-(--pp-muted) hover:underline focus-visible:underline focus-visible:outline-hidden"
      data-see-more=""
    >
      {moreLabel(network, texts)}
    </button>
  );

  return (
    <div
      className={cn(
        className,
        overlay &&
          expanded &&
          'pointer-events-auto max-h-40 overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:outline-(--pp-link)'
      )}
      // Text that scrolls has to take the arrow keys.
      tabIndex={overlay && expanded ? 0 : undefined}
      data-see-more-state={expanded ? 'expanded' : 'folded'}
    >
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
            {inlineMore ? (
              more
            ) : (
              // Keeps its room, so the measurement does not flip back and forth.
              <span aria-hidden="true" className="invisible">
                {moreLabel(network, texts)}
              </span>
            )}
          </>
        ) : null}
      </p>
      {overflowing ? <div className="mt-0.5">{more}</div> : null}
    </div>
  );
});
