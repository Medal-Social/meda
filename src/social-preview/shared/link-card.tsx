'use client';

/**
 * The card a network unfurls a link into, from the post's cached Open Graph
 * data the app hands in. One component, the network's shape:
 *
 * - `x`: the large-image card — photo with the domain over its corner.
 * - `facebook`: photo, then a grey strip with the DOMAIN, title and summary.
 * - `linkedin`: photo, then title and domain.
 * - `bordered`: Bluesky and Threads — a rounded card with photo, title,
 *   summary and domain.
 * - `chat`: Telegram, Discord, Slack, Teams, Google Chat — an accent bar
 *   with site name, title, summary and a photo.
 */

import { memo } from 'react';
import { cn } from '../../lib/utils.js';
import { usePreviewConfig } from '../config.js';
import { displayHost } from '../model/rich-text.js';
import type { PreviewLink } from '../types.js';

export type LinkCardVariant = 'x' | 'facebook' | 'linkedin' | 'bordered' | 'chat';

const CARD_IMAGE = { width: 1200, height: 628, fit: 'cover' as const, quality: 80 };

function CardImage({ src, className }: { src: string; className?: string }) {
  const { Image } = usePreviewConfig();
  return (
    <div className={cn('relative aspect-[1.91/1] overflow-hidden bg-(--pp-surface)', className)}>
      <Image
        src={src}
        alt=""
        options={CARD_IMAGE}
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover"
      />
    </div>
  );
}

export const LinkCard = memo(function LinkCard({
  link,
  variant,
  className,
}: {
  link: PreviewLink;
  variant: LinkCardVariant;
  className?: string;
}) {
  const host = displayHost(link.url);
  const title = link.title?.trim() || host;

  if (variant === 'x') {
    return (
      <div
        className={cn('overflow-hidden rounded-2xl border border-(--pp-border)', className)}
        data-link-card="x"
      >
        {link.image ? (
          <div className="relative">
            <CardImage src={link.image} />
            <span className="absolute start-3 bottom-3 max-w-[85%] truncate rounded bg-black/70 px-1.5 py-0.5 text-xs text-white">
              {title}
            </span>
          </div>
        ) : (
          <div className="px-3 py-2.5">
            <p className="truncate text-sm text-(--pp-muted)">{host}</p>
            <p className="truncate text-sm">{title}</p>
          </div>
        )}
        {link.image ? (
          <p className="truncate px-3 pt-1 pb-0 text-xs text-(--pp-muted)">
            {/* X prints the site under the card. */}
            {host}
          </p>
        ) : null}
      </div>
    );
  }

  if (variant === 'chat') {
    return (
      <div
        className={cn(
          'flex max-w-md gap-3 rounded-md border-s-4 border-(--pp-link) bg-(--pp-surface) p-3',
          className
        )}
        data-link-card="chat"
      >
        <div className="min-w-0 flex-1 space-y-1">
          <p className="truncate text-xs font-semibold text-(--pp-link)">
            {link.siteName?.trim() || host}
          </p>
          <p dir="auto" className="line-clamp-2 text-sm font-semibold wrap-anywhere">
            {title}
          </p>
          {link.description ? (
            <p dir="auto" className="line-clamp-3 text-sm wrap-anywhere text-(--pp-muted)">
              {link.description}
            </p>
          ) : null}
          {link.image ? <CardImage src={link.image} className="mt-2 rounded" /> : null}
        </div>
      </div>
    );
  }

  if (variant === 'bordered') {
    return (
      <div
        className={cn('overflow-hidden rounded-xl border border-(--pp-border)', className)}
        data-link-card="bordered"
      >
        {link.image ? <CardImage src={link.image} /> : null}
        <div className="space-y-0.5 px-3 py-2.5">
          <p dir="auto" className="line-clamp-2 text-sm font-semibold wrap-anywhere">
            {title}
          </p>
          {link.description ? (
            <p dir="auto" className="line-clamp-2 text-sm wrap-anywhere text-(--pp-muted)">
              {link.description}
            </p>
          ) : null}
          <p className="truncate border-t border-(--pp-border) pt-1.5 text-xs text-(--pp-muted)">
            {host}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('overflow-hidden', className)} data-link-card={variant}>
      {link.image ? <CardImage src={link.image} /> : null}
      <div className="space-y-0.5 bg-(--pp-surface) px-3 py-2.5">
        {variant === 'facebook' ? (
          <p className="truncate text-xs text-(--pp-muted) uppercase">{host}</p>
        ) : null}
        <p dir="auto" className="line-clamp-2 text-sm font-semibold wrap-anywhere">
          {title}
        </p>
        {variant === 'facebook' && link.description ? (
          <p className="truncate text-sm wrap-anywhere text-(--pp-muted)">{link.description}</p>
        ) : null}
        {variant === 'linkedin' ? (
          <p className="truncate text-xs text-(--pp-muted)">{host}</p>
        ) : null}
      </div>
    </div>
  );
});
