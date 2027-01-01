'use client';

/**
 * Who the post goes out as: the page's, board's or profile's picture, name
 * and handle, never the login behind
 * the connection.
 */

import { memo, type ReactNode, useState } from 'react';
import { cn } from '../../lib/utils.js';
import { splitGraphemes } from '../model/graphemes.js';
import type { PreviewIdentity } from '../types.js';

const AVATAR_SIZE = {
  xs: 'size-6 text-[length:var(--text-caption,0.75rem)] leading-[1.4]',
  sm: 'size-8 text-xs',
  md: 'size-10 text-sm',
  lg: 'size-12 text-base',
} as const;

export type AvatarSize = keyof typeof AVATAR_SIZE;

/** The account's picture, or its initial on the network's surface colour. */
export const PreviewAvatar = memo(function PreviewAvatar({
  identity,
  size = 'md',
  shape = 'circle',
  className,
}: {
  identity: PreviewIdentity;
  size?: AvatarSize;
  /** LinkedIn company pages and Slack use rounded squares. */
  shape?: 'circle' | 'square';
  className?: string;
}) {
  const initial = firstGrapheme(identity.name).toUpperCase() || '?';
  // A picture that fails to load (expired CDN link, blocked host) used to leave
  // the browser's broken-image mark over the initial; remember the failed URL
  // so a new picture gets its own attempt.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const avatarUrl =
    identity.avatarUrl && identity.avatarUrl !== failedUrl ? identity.avatarUrl : null;
  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-(--pp-surface) font-semibold text-(--pp-muted)',
        shape === 'circle' ? 'rounded-full' : 'rounded-md',
        AVATAR_SIZE[size],
        className
      )}
      aria-hidden="true"
    >
      {/* Not behind the picture: a logo without a background would show it. */}
      {avatarUrl ? null : initial}
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailedUrl(avatarUrl)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : null}
    </span>
  );
});

/** The first user-perceived character of a name: a flag or a family emoji stays whole. */
export function firstGrapheme(name: string): string {
  return splitGraphemes(name.trim())[0] ?? '';
}

/** `@handle`, or null when the destination has none. */
export function handleOf(identity: PreviewIdentity): string | null {
  const bare = identity.handle?.trim().replace(/^@+/, '').trim();
  return bare ? `@${bare}` : null;
}

/** Decorative network chrome (like/share/save icons): never announced, never focusable. */
export function Decorative({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span aria-hidden="true" className={cn('pointer-events-none select-none', className)}>
      {children}
    </span>
  );
}
