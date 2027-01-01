'use client';

/**
 * Google Business Profile: an update, an offer or an event (`gbpPostType`) —
 * the photo in its 4:3 crop, the event or offer title and dates, the offer's
 * code and terms, the text, and the post's button («Book», «Order online»,
 * «Call now» …; an update without one whose text links somewhere shows
 * «Learn more»). Google's own light or dark palette, not a generic white card.
 */

import { Share2 } from 'lucide-react';
import { memo } from 'react';
import { type ResolvedPreviewConfig, usePreviewConfig } from '../config.js';
import { formatPreviewDate } from '../model/date.js';
import { previewAspect } from '../model/format.js';
import { Decorative, PreviewAvatar } from '../shared/identity.js';
import { PreviewMedia } from '../shared/media.js';
import { RichText } from '../shared/rich-text.js';
import { TextSlot } from '../shared/text-slot.js';
import type { SocialPreviewTexts } from '../texts.js';
import type { PreviewRenderProps } from '../types.js';

function kindLabelOf(format: string, texts: SocialPreviewTexts): string | null {
  if (format === 'offer') return texts.googleBusiness.offer;
  if (format === 'event') return texts.googleBusiness.event;
  return null;
}

/**
 * A stored `YYYY-MM-DD` / `YYYY-MM-DDTHH:MM` as the reader's locale writes it. It is
 * the business's own calendar date, so it is read and written in one fixed zone:
 * no device or app time zone may move it to the day before.
 */
function formatLocalDate(
  value: string,
  now: number,
  { formatters, locale }: Pick<ResolvedPreviewConfig, 'formatters' | 'locale'>
): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(value);
  if (!match) return value;
  const [, year, month, day, hours, minutes] = match;
  const instant = Date.UTC(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hours ?? 0),
    Number(minutes ?? 0)
  );
  const yearIn = (at: number, zone?: Intl.DateTimeFormatOptions) =>
    formatters.date(at, { ...zone, year: 'numeric' }, locale);
  return formatters.date(
    instant,
    {
      timeZone: 'UTC',
      day: 'numeric',
      month: 'short',
      ...(yearIn(instant, { timeZone: 'UTC' }) === yearIn(now) ? {} : { year: 'numeric' }),
      ...(hours ? { hour: 'numeric', minute: '2-digit' } : {}),
    },
    locale
  );
}

function buttonLabel(
  props: PreviewRenderProps,
  { rules, texts }: Pick<ResolvedPreviewConfig, 'rules' | 'texts'>
): string | null {
  const { post, format } = props;
  // Google ignores the button of an offer.
  if (format === 'offer') return null;
  const chosen = post.callToAction && texts.googleBusiness.buttons[post.callToAction];
  if (chosen) return chosen;
  if (format === 'update' && rules.findLinks(post.text).length > 0) {
    return texts.googleBusiness.learnMore;
  }
  return null;
}

function GoogleBusinessRenderer(props: PreviewRenderProps) {
  const { post, format, now } = props;
  const config = usePreviewConfig();
  const aspect = previewAspect('google_business', 'update', config.rules);
  const kindLabel = kindLabelOf(format, config.texts);
  const button = buttonLabel(props, config);
  return (
    <div className="p-4" data-google-business-format={format}>
      <div className="flex items-center gap-3">
        <PreviewAvatar identity={post.identity} size="md" />
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-medium">{post.identity.name}</p>
          <p className="text-xs text-(--pp-muted)">{formatPreviewDate(post.date, now, config)}</p>
        </div>
      </div>
      {post.media[0] ? (
        <PreviewMedia item={post.media[0]} aspect={aspect} className="mt-3 rounded-lg" />
      ) : null}
      {kindLabel ? (
        <p className="mt-3 text-xs font-medium tracking-wide text-(--pp-muted) uppercase">
          {kindLabel}
        </p>
      ) : null}
      {kindLabel && post.title ? (
        <p dir="auto" className="mt-1 text-lg font-medium wrap-anywhere">
          {post.title}
        </p>
      ) : null}
      {kindLabel && post.dates ? (
        <p className="mt-0.5 text-sm text-(--pp-muted)" data-google-business-dates="">
          {formatLocalDate(post.dates.start, now, config)} –{' '}
          {formatLocalDate(post.dates.end, now, config)}
        </p>
      ) : null}
      <TextSlot editor={props.editor} text={post.text} post={post} className="mt-3 text-sm">
        <p className="mt-3 text-sm break-words whitespace-pre-wrap" dir="auto" data-preview-text="">
          <RichText text={post.text} />
        </p>
      </TextSlot>
      {format === 'offer' && post.offer?.couponCode ? (
        <p
          className="mt-3 rounded-md border border-dashed border-(--pp-border) px-3 py-2 text-center text-sm font-medium"
          data-google-business-coupon=""
        >
          {post.offer.couponCode}
        </p>
      ) : null}
      {format === 'offer' && post.offer?.terms ? (
        <p className="mt-2 text-xs text-(--pp-muted)">{post.offer.terms}</p>
      ) : null}
      <div className="mt-4 flex items-center justify-between">
        {button ? (
          <Decorative className="rounded-full bg-(--pp-accent) px-4 py-2 text-sm font-medium text-(--pp-on-accent)">
            {button}
          </Decorative>
        ) : (
          <span />
        )}
        <Decorative className="text-(--pp-muted)">
          <Share2 className="size-5" />
        </Decorative>
      </div>
    </div>
  );
}

export default memo(GoogleBusinessRenderer);
