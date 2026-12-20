'use client';

import type { LucideIcon } from 'lucide-react';
import { Monitor, Moon, Sun } from 'lucide-react';
import {
  cloneElement,
  createElement,
  Fragment,
  isValidElement,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useRef,
} from 'react';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '../../components/ui/drawer.js';
import { cn } from '../../lib/utils.js';
import type { ContextRailProps } from '../context-rail.js';
import type { IconRailItem, IconRailProps } from '../icon-rail.js';
import { useMedaShell } from '../shell-provider.js';
import { useTheme } from '../theme.js';
import type {
  ContextModule,
  ContextRailHeader,
  ContextRailScroll,
  PanelView,
  ShellRenderContext,
  WorkspaceMenuItem,
} from '../types.js';

export interface MobileDrawersProps {
  /** Menu drawer source (icon-rail items). */
  menuItems?: IconRailItem[];
  /** Active menu item id, sourced from icon rail config. */
  menuActiveId?: string;
  /** Custom menu link renderer, sourced from icon rail config. */
  menuRenderLink?: IconRailProps['renderLink'];
  /** Workspace-level menu items rendered after icon rail links on mobile. */
  workspaceMenuItems?: WorkspaceMenuItem[];
  /** Workspace-level footer rendered after workspace items and the theme toggle. */
  workspaceMenuFooter?: ReactNode;
  /** Module drawer source (current app's context-rail module). */
  module?: ContextModule;
  /** App id used when rendering module custom content. */
  moduleAppId?: string;
  /** Active module item id, sourced from context rail config. */
  moduleActiveItemId?: string;
  /** Custom module link renderer, sourced from context rail config. */
  moduleRenderLink?: ContextRailProps['renderLink'];
  /** Header behavior mirrored from the desktop ContextRail. */
  moduleHeader?: ContextRailHeader;
  /** Scroll behavior mirrored from the desktop ContextRail. */
  moduleScroll?: ContextRailScroll;
  /**
   * Desktop header "leading" content (section tabs) surfaced under the menu
   * drawer on mobile. Anchors inside auto-close the drawer on click.
   */
  sectionTabs?: ReactNode;
  /** Panels drawer source. */
  panelViews?: PanelView[];
  /**
   * Default panel view id. Used when ctx.panel.activeView is null so the
   * mobile panels drawer opens to the same view as the desktop right panel.
   * Without this, mobile would always fall back to panelViews[0].
   */
  defaultView?: string;
  /** Custom content drawers keyed by id from MobileBottomNavItem.opens render fn. */
  customContent?: Record<string, (close: () => void) => ReactNode>;
  className?: string;
}

/**
 * Renders all four mobile drawer slots (Menu / Module / Panels / AI) plus
 * any custom-content drawers. Mount once near the AppShell root; drawers
 * open/close via `ctx.mobileDrawer.open` provider state.
 */
/* v8 ignore next — v8 phantom duplicate function record for MobileDrawers */
export function MobileDrawers({
  menuItems = [],
  menuActiveId,
  menuRenderLink,
  workspaceMenuItems,
  workspaceMenuFooter,
  module,
  moduleAppId,
  moduleActiveItemId,
  moduleRenderLink,
  moduleHeader,
  moduleScroll,
  sectionTabs,
  panelViews = [],
  defaultView,
  customContent = {},
}: MobileDrawersProps) {
  const ctx = useMedaShell();
  const open = ctx.mobileDrawer.open;
  const setOpen = ctx.mobileDrawer.setOpen;
  const close = () => setOpen(null);
  const renderCtx: ShellRenderContext = {
    workspaceId: ctx.workspace.id,
    appId: ctx.activeAppId,
  };
  const moduleRenderCtx: ShellRenderContext = {
    workspaceId: ctx.workspace.id,
    appId: moduleAppId ?? ctx.activeAppId,
  };

  return (
    <>
      <MenuDrawer
        open={open === 'menu-drawer'}
        onClose={close}
        items={menuItems}
        activeId={menuActiveId}
        renderLink={menuRenderLink}
        workspaceItems={workspaceMenuItems}
        workspaceFooter={workspaceMenuFooter}
        sectionTabs={sectionTabs}
      />
      <ModuleDrawer
        open={open === 'module-drawer'}
        onClose={close}
        module={module}
        activeItemId={moduleActiveItemId}
        renderCtx={moduleRenderCtx}
        renderLink={moduleRenderLink}
        header={moduleHeader}
        scroll={moduleScroll}
      />
      <PanelsDrawer
        open={open === 'panels-drawer'}
        onClose={close}
        panelViews={panelViews}
        defaultView={defaultView}
        renderCtx={renderCtx}
      />
      <AiDrawer
        open={open === 'ai-drawer'}
        onClose={close}
        panelViews={panelViews}
        renderCtx={renderCtx}
      />

      {/* Custom drawers from MobileBottomNavItem.opens render fns */}
      {Object.entries(customContent).map(([id, renderFn]) => (
        <Drawer key={id} open={open === id} onOpenChange={(o) => !o && close()} direction="bottom">
          <DrawerContent>{renderFn(close)}</DrawerContent>
        </Drawer>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------
// Internal sub-drawers
// ---------------------------------------------------------------------------

function MenuDrawer({
  open,
  onClose,
  items,
  activeId,
  renderLink,
  workspaceItems,
  workspaceFooter,
  sectionTabs,
}: {
  open: boolean;
  onClose: () => void;
  items: IconRailItem[];
  activeId?: string;
  renderLink?: IconRailProps['renderLink'];
  workspaceItems?: WorkspaceMenuItem[];
  workspaceFooter?: ReactNode;
  sectionTabs?: ReactNode;
}) {
  const hasIconItems = items.length > 0;
  const hasWorkspaceItems = Array.isArray(workspaceItems) && workspaceItems.length > 0;
  const hasSectionTabs = sectionTabs != null;

  // The desktop "leading" section tabs (e.g. Home / Inbox), the workspace
  // footer and consumer content all live in this drawer on mobile. Close it
  // whenever something inside navigates or opens an overlay outside it, so a
  // search dialog never opens on top of a drawer that is still open.
  const handleClickCapture = useCloseOnLeave(open, onClose);

  /* v8 ignore next — v8 phantom duplicate return statement for MenuDrawer */
  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()} direction="left">
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Menu</DrawerTitle>
          <DrawerDescription className="sr-only">
            Switch between primary app areas.
          </DrawerDescription>
        </DrawerHeader>
        <div className="flex flex-col gap-2 p-2" onClickCapture={handleClickCapture}>
          {hasSectionTabs && (
            <>
              {/* A horizontal scroller: a sideways swipe scrolls the tabs
                  instead of dismissing the drawer. */}
              <div
                data-meda-mobile-section-tabs=""
                data-base-ui-swipe-ignore=""
                className="flex h-9 items-stretch overflow-x-auto px-1"
              >
                {sectionTabs}
              </div>
              <div className="h-px bg-border" />
            </>
          )}
          {hasIconItems && (
            <nav aria-label="Primary navigation" className="flex flex-col gap-0.5">
              {items.map((item) => (
                <MenuDrawerItem
                  key={item.id}
                  item={item}
                  isActive={item.id === activeId}
                  onClose={onClose}
                  renderLink={renderLink}
                />
              ))}
            </nav>
          )}
          {(hasIconItems || hasWorkspaceItems) && <div className="h-px bg-border" />}
          <nav aria-label="Workspace menu" className="flex flex-col gap-0.5">
            {workspaceItems?.map((item) => (
              <Fragment key={item.id}>
                <WorkspaceMenuDrawerItem item={item} onClose={onClose} />
                {item.separatorAfter && <div className="my-1 h-px bg-border" />}
              </Fragment>
            ))}
            <MobileThemeMenuItem onClose={onClose} />
          </nav>
          {workspaceFooter}
        </div>
      </DrawerContent>
    </Drawer>
  );
}

/** Overlays that sit on top of the page: dialogs, menus, listboxes. */
const OVERLAY_SELECTOR =
  '[role="dialog"],[role="alertdialog"],[role="menu"],[role="listbox"],dialog[open]';
/** Controls whose press may navigate or open an overlay. */
const CONTROL_SELECTOR = 'button,[role="button"],[role="link"],[role="menuitem"],[role="tab"]';
/**
 * Fallback ownership when the React tree cannot be read: a control that
 * declares its popup (a menu, popover or select trigger) owns what it opens.
 */
const POPUP_TRIGGER_SELECTOR =
  '[aria-haspopup]:not([aria-haspopup="false"]),[aria-expanded],[aria-controls]';
/** Explicit opt-out on a control or an ancestor: its presses never close the drawer. */
const KEEP_OPEN_SELECTOR = '[data-meda-drawer-keep-open]';
/** How long after a press a lazily rendered overlay still counts. */
const LEAVE_WATCH_MS = 1000;

type FiberLike = { return: FiberLike | null; stateNode: unknown };

/**
 * Whether `el` was rendered from inside `owner` in the React tree, portals
 * included: `true`/`false`, or `null` when `el` carries no React fiber (not
 * rendered by React, or a React version that stores it differently).
 */
function isReactOwnedBy(el: Element, owner: Element): boolean | null {
  const key = Object.keys(el).find((name) => name.startsWith('__reactFiber$'));
  if (key == null) return null;
  let fiber = (el as unknown as Record<string, FiberLike | undefined>)[key] ?? null;
  while (fiber != null) {
    if (fiber.stateNode === owner) return true;
    fiber = fiber.return;
  }
  return false;
}

/**
 * Returns a click-capture handler that closes the drawer when a press inside
 * it leaves the drawer:
 *  - a link is pressed (navigation);
 *  - a button-like control changes the URL (router navigation without `<a>`);
 *  - a button-like control opens an overlay (dialog, menu, listbox) OUTSIDE
 *    the drawer's portal, such as an app-level search dialog.
 *
 * Popups the drawer owns keep it open and stay interactive, wherever they
 * portal to: Base UI popups nest in the drawer's portal, and any other overlay
 * rendered from inside the drawer content (a React portal to `<body>`, a
 * Radix or cmdk popup) is found through the React tree. Only overlays owned
 * elsewhere, such as an app-level search dialog, close the drawer.
 */
function useCloseOnLeave(open: boolean, onClose: () => void) {
  const stopRef = useRef<(() => void) | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  useEffect(() => {
    if (!open) stopRef.current?.();
  }, [open]);
  useEffect(() => () => stopRef.current?.(), []);

  return (event: MouseEvent<HTMLElement>) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest('a[href]')) {
      onCloseRef.current();
      return;
    }
    const control = target.closest(CONTROL_SELECTOR);
    if (!control) return;
    if (control.closest(KEEP_OPEN_SELECTOR) != null) return;
    const declaresPopup = control.matches(POPUP_TRIGGER_SELECTOR);

    const content = event.currentTarget;
    const boundary = content.closest('[data-slot="drawer-portal"]') ?? content;
    const isOwned = (el: Element) => {
      if (boundary.contains(el)) return true;
      return isReactOwnedBy(el, content) ?? declaresPopup;
    };
    const isShown = (el: Element) => !el.closest('[hidden]');
    // Only overlays visible at press time are "already open": a mounted but
    // hidden dialog that the press reveals counts as newly opened.
    const before = new Set(Array.from(document.querySelectorAll(OVERLAY_SELECTOR)).filter(isShown));
    const href = window.location.href;

    stopRef.current?.();
    const check = () => {
      if (window.location.href !== href) return leave();
      for (const el of document.querySelectorAll(OVERLAY_SELECTOR)) {
        if (!before.has(el) && isShown(el) && !isOwned(el)) return leave();
      }
    };
    const observer = new MutationObserver(check);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['open', 'hidden', 'role'],
    });
    window.addEventListener('popstate', check);
    window.addEventListener('hashchange', check);
    const timer = window.setTimeout(() => {
      check();
      stop();
    }, LEAVE_WATCH_MS);
    function stop() {
      observer.disconnect();
      window.removeEventListener('popstate', check);
      window.removeEventListener('hashchange', check);
      window.clearTimeout(timer);
      if (stopRef.current === stop) stopRef.current = null;
    }
    function leave() {
      stop();
      onCloseRef.current();
    }
    stopRef.current = stop;
  };
}

const menuItemClassName =
  'flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground';

function MenuDrawerItem({
  item,
  isActive,
  onClose,
  renderLink,
}: {
  item: IconRailItem;
  isActive: boolean;
  onClose: () => void;
  renderLink?: IconRailProps['renderLink'];
}) {
  const Icon = item.icon;
  const children = (
    <>
      <Icon size={18} aria-hidden="true" />
      <span>{item.label}</span>
    </>
  );
  const className = cn(menuItemClassName, isActive && 'bg-accent text-foreground');
  const linkProps = {
    href: item.to,
    className,
    children,
  };

  if (renderLink) {
    return closeAfterLinkClick(
      renderLink({
        item,
        isActive,
        className,
        children,
        linkProps,
      }),
      onClose
    );
  }

  return closeAfterLinkClick(<a {...linkProps} />, onClose);
}

type MenuLinkElementProps = {
  onClick?: (event: MouseEvent<HTMLElement>) => void;
};

function closeAfterLinkClick(link: ReactNode, onClose: () => void): ReactNode {
  if (!isValidElement<MenuLinkElementProps>(link)) {
    return link;
  }

  const originalOnClick = link.props.onClick;
  return cloneElement(link, {
    onClick: (event: MouseEvent<HTMLElement>) => {
      originalOnClick?.(event);
      onClose();
    },
  });
}

function renderWorkspaceIcon(icon: WorkspaceMenuItem['icon']): ReactNode {
  if (icon == null) return null;
  if (isValidElement(icon)) return icon;
  if (typeof icon === 'function') {
    return createElement(icon as LucideIcon, { size: 18, 'aria-hidden': true });
  }
  if (typeof icon === 'object') {
    const candidate = icon as unknown as { $$typeof?: symbol };
    if (candidate.$$typeof != null) {
      return createElement(icon as unknown as LucideIcon, { size: 18, 'aria-hidden': true });
    }
  }
  return icon;
}

function WorkspaceMenuDrawerItem({
  item,
  onClose,
}: {
  item: WorkspaceMenuItem;
  onClose: () => void;
}) {
  const children = (
    <>
      {renderWorkspaceIcon(item.icon)}
      <span>{item.label}</span>
    </>
  );
  const className = cn(
    menuItemClassName,
    item.variant === 'destructive' && 'text-destructive hover:text-destructive'
  );
  const handleClick = () => {
    item.onClick?.();
    onClose();
  };

  if (item.href != null) {
    return closeAfterLinkClick(
      <a
        href={item.href}
        className={className}
        data-variant={item.variant ?? 'default'}
        onClick={() => item.onClick?.()}
      >
        {children}
      </a>,
      onClose
    );
  }

  return (
    <button
      type="button"
      data-variant={item.variant ?? 'default'}
      className={className}
      onClick={handleClick}
    >
      {children}
    </button>
  );
}

type Theme = 'light' | 'dark' | 'system';

const NEXT_THEME: Record<Theme, Theme> = { light: 'dark', dark: 'system', system: 'light' };
const THEME_ICON: Record<Theme, typeof Sun> = { light: Sun, dark: Moon, system: Monitor };
const THEME_LABEL: Record<Theme, string> = {
  light: 'Switch to dark theme',
  dark: 'Switch to system theme',
  system: 'Switch to light theme',
};

function MobileThemeMenuItem({ onClose }: { onClose: () => void }) {
  const { theme, setTheme } = useTheme();
  const Icon = THEME_ICON[theme];

  return (
    <button
      type="button"
      aria-label={THEME_LABEL[theme]}
      className={menuItemClassName}
      onClick={() => {
        setTheme(NEXT_THEME[theme]);
        onClose();
      }}
    >
      <Icon size={18} aria-hidden="true" />
      <span>{THEME_LABEL[theme]}</span>
    </button>
  );
}

function ModuleDrawer({
  open,
  onClose,
  module,
  activeItemId,
  renderCtx,
  renderLink,
  header = 'auto',
  scroll = 'auto',
}: {
  open: boolean;
  onClose: () => void;
  module?: ContextModule;
  activeItemId?: string;
  renderCtx: ShellRenderContext;
  renderLink?: ContextRailProps['renderLink'];
  header?: ContextRailHeader;
  scroll?: ContextRailScroll;
}) {
  const items = module?.items ?? [];
  if (!module || (items.length === 0 && !module.render)) return null;

  const hasRender = typeof module.render === 'function';
  const showHeader = header === 'visible' || (header === 'auto' && items.length > 0 && !hasRender);
  const title = (
    <>
      <DrawerTitle className={showHeader ? undefined : 'sr-only'}>{module.label}</DrawerTitle>
      {module.description && (
        <DrawerDescription className={showHeader ? 'text-muted-foreground text-xs' : 'sr-only'}>
          {module.description}
        </DrawerDescription>
      )}
    </>
  );

  /* v8 ignore next — v8 phantom duplicate return statement for ModuleDrawer */
  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()} direction="left">
      <DrawerContent>
        {showHeader ? <DrawerHeader>{title}</DrawerHeader> : title}
        <div
          data-meda-context-rail-scroll-area=""
          className={cn(
            'min-h-0 flex-1',
            scroll === 'auto' ? 'overflow-y-auto overflow-x-hidden' : 'overflow-hidden'
          )}
        >
          {items.length > 0 && (
            <nav className="flex flex-col gap-0.5 p-2">
              {items.map((item) => {
                const Icon = item.icon;
                const isActive = item.id === activeItemId;
                const className = cn(
                  'flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground',
                  isActive && 'bg-accent text-foreground'
                );
                const children = (
                  <>
                    <Icon size={16} aria-hidden="true" />
                    <span>{item.label}</span>
                  </>
                );
                const linkProps = {
                  href: item.to,
                  'aria-current': isActive ? ('page' as const) : undefined,
                  className,
                  children,
                };
                if (renderLink) {
                  return (
                    <Fragment key={item.id}>
                      {closeAfterLinkClick(
                        renderLink({ item, isActive, className, children, linkProps }),
                        onClose
                      )}
                    </Fragment>
                  );
                }
                return (
                  <Fragment key={item.id}>
                    {closeAfterLinkClick(<a {...linkProps} />, onClose)}
                  </Fragment>
                );
              })}
            </nav>
          )}
          {module.render?.(renderCtx)}
        </div>
      </DrawerContent>
    </Drawer>
  );
}

function PanelsDrawer({
  open,
  onClose,
  panelViews,
  defaultView,
  renderCtx,
}: {
  open: boolean;
  onClose: () => void;
  panelViews: PanelView[];
  defaultView?: string;
  renderCtx: ShellRenderContext;
}) {
  const ctx = useMedaShell();
  const activeView = ctx.panel.activeView;
  const setActiveView = ctx.panel.setActiveView;

  // Hydrate ctx.panel.activeView from defaultView when the drawer opens — matches
  // desktop RightPanel behavior so the tab highlight (aria-current) and provider
  // state stay in sync across viewports. Without this, mobile shows the right
  // content but no tab is marked active.
  useEffect(() => {
    if (open && activeView == null && defaultView && panelViews.some((v) => v.id === defaultView)) {
      setActiveView(defaultView);
    }
  }, [open, activeView, defaultView, panelViews, setActiveView]);

  // Resolution order: explicit user selection → consumer-provided defaultView
  // → first view. Keeps mobile parity with desktop where defaultView is honored.
  const active =
    panelViews.find((v) => v.id === activeView) ??
    (defaultView ? panelViews.find((v) => v.id === defaultView) : undefined) ??
    panelViews[0];

  /* v8 ignore next — v8 phantom duplicate return statement for PanelsDrawer */
  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()} direction="bottom">
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{active?.label ?? 'Panels'}</DrawerTitle>
          <DrawerDescription className="sr-only">
            Contextual panels for the current module.
          </DrawerDescription>
        </DrawerHeader>
        {panelViews.length > 1 && (
          <div className="flex items-center gap-1 border-b border-border px-3 py-2">
            {panelViews.map((view) => (
              <button
                key={view.id}
                type="button"
                onClick={() => ctx.panel.setActiveView(view.id)}
                aria-current={view.id === activeView ? 'true' : undefined}
                className={cn(
                  'rounded-md px-2 py-1 text-sm',
                  view.id === activeView
                    ? 'bg-accent text-accent-foreground'
                    : 'text-muted-foreground hover:bg-accent'
                )}
              >
                {view.label}
              </button>
            ))}
          </div>
        )}
        <div className="flex-1 overflow-y-auto p-3">{active?.render(renderCtx)}</div>
      </DrawerContent>
    </Drawer>
  );
}

function AiDrawer({
  open,
  onClose,
  panelViews,
  renderCtx,
}: {
  open: boolean;
  onClose: () => void;
  panelViews: PanelView[];
  renderCtx: ShellRenderContext;
}) {
  const ctx = useMedaShell();
  const aiView = panelViews.find((v) => v.id === 'ai');

  const setActiveView = ctx.panel.setActiveView;

  // Pin to ai view when drawer opens
  // biome-ignore lint/correctness/useExhaustiveDependencies: setActiveView is stable (from useMemo in provider)
  useEffect(() => {
    if (open && aiView) {
      setActiveView('ai');
    }
  }, [open, aiView]);

  if (!aiView) return null;

  /* v8 ignore next — v8 phantom duplicate return statement for AiDrawer */
  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()} direction="bottom">
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{aiView.label}</DrawerTitle>
          <DrawerDescription className="sr-only">Open the AI assistant panel.</DrawerDescription>
        </DrawerHeader>
        <div className="flex-1 overflow-y-auto p-3">{aiView.render(renderCtx)}</div>
      </DrawerContent>
    </Drawer>
  );
}
