'use client';

import { Drawer as DrawerPrimitive } from '@base-ui/react/drawer';
import type * as React from 'react';
import { createContext, useContext } from 'react';

import { cn } from '../../lib/utils.js';

/**
 * Bottom sheets and edge drawers on Base UI's Drawer (replaced `vaul`).
 *
 * - Swipe to dismiss in the drawer's direction, with scroll-aware hand-off so
 *   a scrolled list inside does not close it. Mark an element
 *   `data-base-ui-swipe-ignore` to opt it out (a horizontal scroller, a slider).
 * - Popovers, menus and selects opened inside a drawer nest their portals in
 *   it, so they stay interactive. No `pointer-events: none` or
 *   `position: fixed` is left on `<body>`.
 * - Focus returns to the element that had it before the drawer opened.
 */

/** The edge a drawer is attached to (vaul's `direction`). */
type DrawerDirection = 'top' | 'bottom' | 'left' | 'right';
type DrawerSwipeDirection = 'up' | 'down' | 'left' | 'right';

const SWIPE_FOR_DIRECTION: Record<DrawerDirection, DrawerSwipeDirection> = {
  top: 'up',
  bottom: 'down',
  left: 'left',
  right: 'right',
};

const DIRECTION_FOR_SWIPE: Record<DrawerSwipeDirection, DrawerDirection> = {
  up: 'top',
  down: 'bottom',
  left: 'left',
  right: 'right',
};

const DrawerDirectionContext = createContext<DrawerSwipeDirection>('down');

type DrawerProps = DrawerPrimitive.Root.Props & {
  /**
   * The edge the drawer is attached to. Kept from the vaul API; maps to
   * `swipeDirection` (`bottom` → `down`, `top` → `up`). `swipeDirection` wins
   * when both are set.
   */
  direction?: DrawerDirection;
};

function Drawer({ direction, swipeDirection, ...props }: DrawerProps) {
  const resolved = swipeDirection ?? SWIPE_FOR_DIRECTION[direction ?? 'bottom'];
  return (
    <DrawerDirectionContext.Provider value={resolved}>
      <DrawerPrimitive.Root data-slot="drawer" swipeDirection={resolved} {...props} />
    </DrawerDirectionContext.Provider>
  );
}

function DrawerTrigger({ ...props }: DrawerPrimitive.Trigger.Props) {
  return <DrawerPrimitive.Trigger data-slot="drawer-trigger" {...props} />;
}

function DrawerPortal({ ...props }: DrawerPrimitive.Portal.Props) {
  return <DrawerPrimitive.Portal data-slot="drawer-portal" {...props} />;
}

function DrawerClose({ ...props }: DrawerPrimitive.Close.Props) {
  return <DrawerPrimitive.Close data-slot="drawer-close" {...props} />;
}

/** vaul's open/close curve, kept so the motion does not change. */
const DRAWER_EASE = 'ease-[cubic-bezier(0.32,0.72,0,1)]';

function DrawerOverlay({ className, ...props }: DrawerPrimitive.Backdrop.Props) {
  return (
    <DrawerPrimitive.Backdrop
      data-slot="drawer-overlay"
      className={cn(
        // Fades with the swipe: a half-dragged drawer shows a half-faded page.
        'fixed inset-0 z-50 bg-black/10 opacity-[calc(1-var(--drawer-swipe-progress,0))] transition-opacity duration-500 data-ending-style:opacity-0 data-starting-style:opacity-0 data-swiping:duration-0 supports-backdrop-filter:backdrop-blur-xs motion-reduce:duration-150 dark:bg-black/40',
        DRAWER_EASE,
        className
      )}
      {...props}
    />
  );
}

/** Where the viewport parks the popup, per dismiss direction. */
const VIEWPORT_ALIGN: Record<DrawerSwipeDirection, string> = {
  down: 'items-end justify-center',
  up: 'items-start justify-center',
  left: 'items-stretch justify-start',
  right: 'items-stretch justify-end',
};

/**
 * Per-direction layout. The bottom sheet is styled with plain utilities so a
 * consumer's `max-h-…` / `rounded-t-…` / `p-…` replaces them through
 * tailwind-merge; the other directions are keyed on `data-swipe-direction`.
 * No transform at rest: a transform would make the popup the containing block
 * for `position: fixed` popups nested inside it.
 */
const POPUP_LAYOUT = [
  'mt-24 max-h-[80vh] w-full rounded-t-xl border-t pb-[env(safe-area-inset-bottom)]',
  'data-[swipe-direction=down]:data-ending-style:[transform:translateY(100%)] data-[swipe-direction=down]:data-starting-style:[transform:translateY(100%)] data-[swipe-direction=down]:data-swiping:[transform:translateY(var(--drawer-swipe-movement-y,0px))]',
  'data-[swipe-direction=up]:mt-0 data-[swipe-direction=up]:mb-24 data-[swipe-direction=up]:rounded-t-none data-[swipe-direction=up]:rounded-b-xl data-[swipe-direction=up]:border-t-0 data-[swipe-direction=up]:border-b data-[swipe-direction=up]:pt-[env(safe-area-inset-top)] data-[swipe-direction=up]:pb-0 data-[swipe-direction=up]:data-ending-style:[transform:translateY(-100%)] data-[swipe-direction=up]:data-starting-style:[transform:translateY(-100%)] data-[swipe-direction=up]:data-swiping:[transform:translateY(var(--drawer-swipe-movement-y,0px))]',
  'data-[swipe-direction=left]:mt-0 data-[swipe-direction=left]:h-full data-[swipe-direction=left]:max-h-none data-[swipe-direction=left]:w-3/4 data-[swipe-direction=left]:rounded-t-none data-[swipe-direction=left]:rounded-r-xl data-[swipe-direction=left]:border-t-0 data-[swipe-direction=left]:border-r data-[swipe-direction=left]:pt-[env(safe-area-inset-top)] data-[swipe-direction=left]:pb-[env(safe-area-inset-bottom)] data-[swipe-direction=left]:pl-[env(safe-area-inset-left)] data-[swipe-direction=left]:sm:max-w-sm data-[swipe-direction=left]:data-ending-style:[transform:translateX(-100%)] data-[swipe-direction=left]:data-starting-style:[transform:translateX(-100%)] data-[swipe-direction=left]:data-swiping:[transform:translateX(var(--drawer-swipe-movement-x,0px))]',
  'data-[swipe-direction=right]:mt-0 data-[swipe-direction=right]:h-full data-[swipe-direction=right]:max-h-none data-[swipe-direction=right]:w-3/4 data-[swipe-direction=right]:rounded-t-none data-[swipe-direction=right]:rounded-l-xl data-[swipe-direction=right]:border-t-0 data-[swipe-direction=right]:border-l data-[swipe-direction=right]:pt-[env(safe-area-inset-top)] data-[swipe-direction=right]:pb-[env(safe-area-inset-bottom)] data-[swipe-direction=right]:pr-[env(safe-area-inset-right)] data-[swipe-direction=right]:sm:max-w-sm data-[swipe-direction=right]:data-ending-style:[transform:translateX(100%)] data-[swipe-direction=right]:data-starting-style:[transform:translateX(100%)] data-[swipe-direction=right]:data-swiping:[transform:translateX(var(--drawer-swipe-movement-x,0px))]',
].join(' ');

function DrawerContent({
  className,
  children,
  showOverlay = true,
  overlayClassName,
  ...props
}: DrawerPrimitive.Popup.Props & {
  showOverlay?: boolean;
  overlayClassName?: string;
}) {
  const swipeDirection = useContext(DrawerDirectionContext);
  const direction = DIRECTION_FOR_SWIPE[swipeDirection];
  return (
    <DrawerPortal>
      {showOverlay ? <DrawerOverlay className={overlayClassName} /> : null}
      <DrawerPrimitive.Viewport
        data-slot="drawer-viewport"
        className={cn(
          'pointer-events-none fixed inset-0 z-50 flex',
          VIEWPORT_ALIGN[swipeDirection]
        )}
      >
        <DrawerPrimitive.Popup
          data-slot="drawer-content"
          data-drawer-direction={direction}
          // Deprecated: kept so existing `[data-vaul-drawer-direction=…]`
          // selectors keep matching. Use `data-drawer-direction`.
          data-vaul-drawer-direction={direction}
          className={cn(
            'group/drawer-content pointer-events-auto relative flex flex-col border-border bg-card text-sm outline-none',
            // Follow the finger, then settle on vaul's curve; a fast flick
            // shortens the exit (`--drawer-swipe-strength`).
            'transition-transform duration-500 data-swiping:select-none data-ending-style:duration-[calc(var(--drawer-swipe-strength,1)*500ms)] data-swiping:duration-0',
            DRAWER_EASE,
            // Reduced motion: fade in place instead of travelling; a
            // swipe-dismiss fades where the finger let go.
            'motion-reduce:transition-opacity motion-reduce:duration-150 motion-reduce:data-ending-style:opacity-0 motion-reduce:data-starting-style:opacity-0 motion-reduce:data-swiping:duration-0 motion-reduce:data-starting-style:[transform:none]! motion-reduce:data-ending-style:[transform:translate(var(--drawer-swipe-movement-x,0px),var(--drawer-swipe-movement-y,0px))]!',
            POPUP_LAYOUT,
            className
          )}
          {...props}
        >
          <div
            aria-hidden="true"
            className="mx-auto mt-4 hidden h-1 w-[100px] shrink-0 rounded-full bg-muted group-data-[swipe-direction=down]/drawer-content:block"
          />
          {/* Lets a mouse select text without starting a swipe. It is the flex
              column the popup's children used to sit in directly, so `flex-1`
              and `mt-auto` children keep their layout. */}
          <DrawerPrimitive.Content className="flex min-h-0 flex-1 flex-col">
            {children}
          </DrawerPrimitive.Content>
        </DrawerPrimitive.Popup>
      </DrawerPrimitive.Viewport>
    </DrawerPortal>
  );
}

function DrawerHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="drawer-header"
      className={cn(
        'flex flex-col gap-0.5 p-4 group-data-[swipe-direction=down]/drawer-content:text-center group-data-[swipe-direction=up]/drawer-content:text-center md:gap-0.5 md:text-left',
        className
      )}
      {...props}
    />
  );
}

function DrawerFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="drawer-footer"
      className={cn('mt-auto flex flex-col gap-2 p-4', className)}
      {...props}
    />
  );
}

function DrawerTitle({ className, ...props }: DrawerPrimitive.Title.Props) {
  return (
    <DrawerPrimitive.Title
      data-slot="drawer-title"
      className={cn(
        'font-semibold text-base text-foreground leading-snug tracking-tight',
        className
      )}
      {...props}
    />
  );
}

function DrawerDescription({ className, ...props }: DrawerPrimitive.Description.Props) {
  return (
    <DrawerPrimitive.Description
      data-slot="drawer-description"
      className={cn('text-muted-foreground text-sm', className)}
      {...props}
    />
  );
}

export type { DrawerDirection, DrawerProps };
export {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  DrawerPortal,
  DrawerTitle,
  DrawerTrigger,
};
