/**
 * Where a feed folds a caption behind «…see more» (`text.seeMore` in the
 * network rules). Pure: the visual line clamp of a wrapped paragraph is the
 * renderer's job (`SeeMoreText` measures it); this cuts at the character
 * count and at the hard line breaks the network counts.
 */

import type { PreviewRules, SeeMoreCutoff } from '../rules.js';
import { splitGraphemes } from './graphemes.js';

export interface SeeMoreCut {
  /** The text shown before the fold (the whole text when nothing is cut). */
  visible: string;
  truncated: boolean;
}

/** How far back a cut may move to land on a word boundary. */
const WORD_BOUNDARY_SLACK = 20;

/** A piece the fold never splits: a grapheme, or a whole link on X. */
interface Unit {
  text: string;
  weight: number;
}

/**
 * `text` as unsplittable units with their weight against the fold. X folds
 * at 280 *weighted* characters — a link is 23 whatever its length, an emoji
 * or a CJK character 2 (`rules.weigh`) — so a long link does not fold a
 * short post and a Japanese one folds where X folds it. Everything else
 * counts one per grapheme.
 */
function unitsOf(text: string, weighted: PreviewRules | undefined): Unit[] {
  const characters = splitGraphemes(text);
  if (!weighted) return characters.map((part) => ({ text: part, weight: 1 }));
  const links = weighted.findLinks(text);
  const units: Unit[] = [];
  let offset = 0;
  let link = 0;
  for (const part of characters) {
    const start = offset;
    offset += part.length;
    while (link < links.length && links[link].end <= start) link += 1;
    const inLink = link < links.length && start >= links[link].start;
    if (!inLink) {
      units.push({ text: part, weight: weighted.weigh(part) });
    } else if (start === links[link].start) {
      units.push({ text: part, weight: 23 });
    } else {
      // The rest of a link joins its first unit: a fold never splits a link.
      const last = units[units.length - 1];
      if (last) last.text += part;
    }
  }
  return units;
}

/**
 * `text` cut where `cutoff` folds it. With both `chars` and `lines` set,
 * whichever comes first wins. A character cut backs off to the last space
 * within a few characters, as feeds do, so a word is not chopped in half.
 * `weighted` measures as X does, with these rules (`text.counting`).
 */
export function cutForSeeMore(
  text: string,
  cutoff: SeeMoreCutoff | null,
  weighted?: PreviewRules
): SeeMoreCut {
  const trimmed = text.replace(/\s+$/u, '');
  if (!cutoff) return { visible: trimmed, truncated: false };

  let visible = trimmed;
  let truncated = false;

  if (cutoff.lines !== undefined) {
    const lines = visible.split('\n');
    if (lines.length > cutoff.lines) {
      visible = lines.slice(0, cutoff.lines).join('\n');
      truncated = true;
    }
  }

  if (cutoff.chars !== undefined) {
    const units = unitsOf(visible, weighted);
    let weight = 0;
    let over = -1;
    for (let index = 0; index < units.length; index += 1) {
      weight += units[index].weight;
      if (weight > cutoff.chars) {
        over = index;
        break;
      }
    }
    if (over !== -1) {
      let end = over;
      for (let index = over; index > over - WORD_BOUNDARY_SLACK; index -= 1) {
        if (index > 0 && /^\s+$/u.test(units[index]?.text ?? '')) {
          end = index;
          break;
        }
      }
      visible = units
        .slice(0, end)
        .map((unit) => unit.text)
        .join('');
      truncated = true;
    }
  }

  return { visible: truncated ? visible.replace(/\s+$/u, '') : visible, truncated };
}
