'use client';

/**
 * One post as one network will show it.
 *
 * - The network's renderer loads lazily (`registry.ts`), so a page pays only
 *   for the networks it shows.
 * - Typing stays responsive: the preview renders from `useDeferredValue(post)`,
 *   so a keystroke updates the text field first and the preview after.
 * - It paints in the network's own light or dark colours, in a phone or a
 *   desktop frame (`frameToggle` lets the reader switch).
 */

import { Monitor, Smartphone } from 'lucide-react';
import {
  type ComponentType,
  memo,
  type ReactNode,
  Suspense,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { cn } from '../lib/utils.js';
import { usePreviewConfig } from './config.js';
import { resolvePreviewFormat } from './model/format.js';
import { normalizePost } from './model/normalize.js';
import { isKnownNetwork, RENDERERS, reloadRenderer } from './registry.js';
import { PreviewBoundary } from './shared/preview-boundary.js';
import { PreviewShell } from './shared/shell.js';
import { isOverlayFormat, type NetworkPalette } from './theme.js';
import type {
  PreviewFrame,
  PreviewLink,
  PreviewNetworkId,
  PreviewPost,
  PreviewRenderProps,
  PreviewTheme,
} from './types.js';

/** Vertical video and the phone-first networks open in the phone frame. */
function defaultPreviewFrame(post: PreviewPost, format: string): PreviewFrame {
  if (isOverlayFormat(post.network, format)) return 'phone';
  return post.network === 'instagram' || post.network === 'threads' ? 'phone' : 'desktop';
}

export interface SocialPreviewProps {
  post: PreviewPost;
  /** The app's theme; the network's own light or dark colours follow it (default `light`). */
  theme?: PreviewTheme;
  /** Draw in this frame until the reader picks one (default: the network's usual one). */
  frame?: PreviewFrame;
  /** Show the phone / desktop switch above the preview. */
  frameToggle?: boolean;
  /** The card for `linkCardUrl(post)`, once the app has loaded it. */
  link?: PreviewLink | null;
  /** The instant «now» is measured against (default: when the preview was first drawn). */
  now?: number;
  /** Stands in the place of the post's text: a text field, to edit the post in its preview. */
  editor?: ReactNode;
  /** Colours that replace the network's own, such as `X_DIM_PALETTE`. */
  palette?: Partial<NetworkPalette>;
  className?: string;
}

export const SocialPreview = memo(function SocialPreview({
  post,
  theme = 'light',
  frame,
  frameToggle = false,
  link = null,
  now,
  editor,
  palette,
  className,
}: SocialPreviewProps) {
  const { rules } = usePreviewConfig();
  const latest = useDeferredValue(post);
  const deferred = useMemo(() => normalizePost(latest, isKnownNetwork), [latest]);
  const format = useMemo(() => resolvePreviewFormat(deferred, rules), [deferred, rules]);
  // A frame the reader picked holds for this network and format only: the
  // next tab (a Reel after a LinkedIn post) opens in its own usual frame.
  const frameKey = `${deferred.network}:${format}`;
  const [chosen, setChosen] = useState<{ key: string; frame: PreviewFrame } | null>(null);
  const activeFrame =
    (chosen?.key === frameKey ? chosen.frame : null) ??
    frame ??
    defaultPreviewFrame(deferred, format);
  // One clock per mount: a scheduled date reads the same on every re-render.
  const [mountedAt] = useState(Date.now);
  const [reloaded, setReloaded] = useState<{
    network: PreviewNetworkId;
    Renderer: ComponentType<PreviewRenderProps>;
  } | null>(null);
  const { network } = deferred;
  const Renderer = reloaded?.network === network ? reloaded.Renderer : RENDERERS[network];

  return (
    <div className={cn('flex flex-col gap-2', className)} data-post-preview-root="">
      {frameToggle ? (
        <FrameToggle
          frame={activeFrame}
          onChange={(next) => setChosen({ key: frameKey, frame: next })}
        />
      ) : null}
      <PreviewShell
        network={deferred.network}
        networkName={deferred.networkName}
        format={format}
        theme={theme}
        frame={activeFrame}
        palette={palette}
      >
        <PreviewBoundary
          // Another account's post starts afresh: folded, with no video playing.
          key={`${network}:${deferred.identity.handle ?? deferred.identity.name}`}
          fallback={(retry) => <PreviewFailed onRetry={retry} />}
          onRetry={() => setReloaded({ network, Renderer: reloadRenderer(network) })}
        >
          <Suspense fallback={<PreviewSkeleton />}>
            <Renderer
              post={deferred}
              format={format}
              theme={theme}
              frame={activeFrame}
              link={link}
              now={now ?? mountedAt}
              editor={editor}
            />
          </Suspense>
        </PreviewBoundary>
      </PreviewShell>
    </div>
  );
});

function PreviewFailed({ onRetry }: { onRetry: () => void }) {
  const { texts } = usePreviewConfig();
  return (
    <div role="alert" className="flex flex-col items-center gap-2 p-6 text-center text-sm">
      <p className="text-(--pp-muted)">{texts.failed}</p>
      <button
        type="button"
        onClick={onRetry}
        className="cursor-pointer rounded-md px-3 py-1.5 font-medium text-(--pp-link) hover:underline focus-visible:outline-2 focus-visible:outline-(--pp-link) pointer-coarse:min-h-11"
      >
        {texts.retry}
      </button>
    </div>
  );
}

const SKELETON_DELAY_MS = 200;
const BONE = 'animate-pulse motion-reduce:animate-none rounded-md bg-muted';

/** Shown only when the renderer takes a moment, so a fast one does not flicker. */
function PreviewSkeleton() {
  const { texts } = usePreviewConfig();
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setShown(true), SKELETON_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);
  if (!shown) return null;
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={texts.loading}
      className="space-y-3 p-4"
      data-post-preview-loading=""
    >
      <div className="flex items-center gap-3">
        <div className={cn(BONE, 'size-10 rounded-full')} />
        <div className="flex-1 space-y-1.5">
          <div className={cn(BONE, 'h-3 w-1/3')} />
          <div className={cn(BONE, 'h-3 w-1/5')} />
        </div>
      </div>
      <div className={cn(BONE, 'h-3 w-full')} />
      <div className={cn(BONE, 'h-3 w-4/5')} />
      <div className={cn(BONE, 'aspect-video w-full rounded-lg')} />
    </div>
  );
}

function FrameToggle({
  frame,
  onChange,
}: {
  frame: PreviewFrame;
  onChange: (frame: PreviewFrame) => void;
}) {
  const words = usePreviewConfig().texts.frame;
  const options = [
    { value: 'phone' as const, icon: Smartphone, label: words.phone },
    { value: 'desktop' as const, icon: Monitor, label: words.desktop },
  ];
  return (
    <fieldset className="flex items-center justify-center gap-1" data-preview-frame-toggle="">
      <legend className="sr-only">{words.label}</legend>
      {options.map(({ value, icon: Icon, label }) => (
        <button
          key={value}
          type="button"
          aria-pressed={frame === value}
          onClick={() => onChange(value)}
          className={cn(
            'inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs pointer-coarse:h-11',
            'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden',
            frame === value
              ? 'bg-accent font-medium text-foreground'
              : 'text-muted-foreground hover:bg-accent/60'
          )}
        >
          <Icon className="size-3.5" aria-hidden="true" />
          {label}
        </button>
      ))}
    </fieldset>
  );
}
