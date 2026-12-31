'use client';

/**
 * The frame around every preview: a phone-width feed (with a decorative
 * status bar) or the network's desktop column, painted in the network's own
 * light or dark palette through `--pp-*` custom properties.
 */

import type { ReactNode } from 'react';
import { cn } from '../../lib/utils.js';
import { usePreviewConfig } from '../config.js';
import { networkLabel } from '../network-label.js';
import { type NetworkPalette, paletteStyle, resolvePalette } from '../theme.js';
import type { PreviewFrame, PreviewNetworkId, PreviewTheme } from '../types.js';

export function PreviewShell({
  network,
  format,
  theme,
  frame,
  networkName,
  palette: overrides,
  className,
  children,
}: {
  network: PreviewNetworkId;
  format: string;
  theme: PreviewTheme;
  frame: PreviewFrame;
  /** The name of a `generic` network. */
  networkName?: string;
  /** Colours that replace the network's own, such as X's dim theme. */
  palette?: Partial<NetworkPalette>;
  className?: string;
  children: ReactNode;
}) {
  const { texts } = usePreviewConfig();
  const { palette, scheme } = resolvePalette(network, format, theme);
  const name = networkName ?? networkLabel(network);
  return (
    <article
      aria-label={texts.preview(name)}
      data-post-preview={network}
      data-format={format}
      data-theme={scheme}
      data-frame={frame}
      style={paletteStyle({ ...palette, ...overrides }, scheme)}
      className={cn(
        'mx-auto w-full overflow-hidden break-words bg-(--pp-bg) text-start text-(--pp-fg)',
        frame === 'phone'
          ? 'max-w-[24rem] rounded-[1.75rem] border-[6px] border-(--pp-border) shadow-[var(--card-shadow,0_1px_2px_rgb(0_0_0/0.08))]'
          : 'max-w-[37.5rem] rounded-xl border border-(--pp-border)',
        className
      )}
    >
      {frame === 'phone' ? (
        <div
          aria-hidden="true"
          className="flex h-6 items-center justify-between px-5 text-[length:var(--text-caption,0.75rem)] leading-[1.4] font-semibold text-(--pp-fg)"
        >
          <span>9:41</span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-3 rounded-[2px] bg-(--pp-fg) opacity-80" />
            <span className="h-2 w-4 rounded-[3px] border border-(--pp-fg) opacity-80" />
          </span>
        </div>
      ) : null}
      {children}
    </article>
  );
}
