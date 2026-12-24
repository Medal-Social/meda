'use client';

import {
  type ReactNode,
  useId,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import { type PanelViewRegistration, useMedaShell } from './shell-provider.js';
import type { PanelView, ShellRenderContext } from './types.js';

export interface PanelViewsProviderProps {
  views: PanelView[];
  defaultView?: string;
  children: ReactNode;
}

export interface ResolvedPanelViews {
  panelViews: PanelView[];
  defaultView?: string;
}

export function mergePanelViews(
  staticViews: PanelView[] = [],
  registrations: PanelViewRegistration[],
  staticDefaultView?: string
): ResolvedPanelViews {
  const panelViews: PanelView[] = [];

  for (const view of staticViews) {
    panelViews.push(view);
  }

  let defaultView = staticDefaultView;

  for (const registration of registrations) {
    for (const view of registration.views) {
      const previousIndex = panelViews.findIndex((existingView) => existingView.id === view.id);
      if (previousIndex >= 0) {
        panelViews.splice(previousIndex, 1);
      }
      panelViews.push(view);
    }
    if (registration.defaultView !== undefined) {
      defaultView = registration.defaultView;
    }
  }

  return defaultView === undefined ? { panelViews } : { panelViews, defaultView };
}

export function useResolvedPanelViews(
  staticViews: PanelView[] = [],
  staticDefaultView?: string
): ResolvedPanelViews {
  const { panelViews } = useMedaShell();

  return useMemo(
    () => mergePanelViews(staticViews, panelViews.registrations, staticDefaultView),
    [staticViews, panelViews.registrations, staticDefaultView]
  );
}

function getPanelViewsSignature(views: PanelView[]): string {
  return views.map((view) => `${view.id}\u001f${view.label}`).join('\u001e');
}

interface LatestViews {
  get: () => PanelView[];
  set: (views: PanelView[]) => void;
  subscribe: (listener: () => void) => () => void;
}

function createLatestViews(initial: PanelView[]): LatestViews {
  let current = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => current,
    set: (views) => {
      if (views === current) return;
      current = views;
      for (const listener of listeners) listener();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/**
 * A registered view's content. It subscribes to the provider's latest views
 * itself: the panel around it keeps the element it was given for as long as
 * the registration is the same, so it would never ask for newer content.
 */
function RegisteredPanelView({
  latest,
  id,
  ctx,
}: {
  latest: LatestViews;
  id: string;
  ctx: ShellRenderContext;
}) {
  const views = useSyncExternalStore(latest.subscribe, latest.get, latest.get);
  return <>{views.find((view) => view.id === id)?.render(ctx) ?? null}</>;
}

function registeredView({ id, label, icon }: PanelView, latest: LatestViews): PanelView {
  return {
    id,
    label,
    icon,
    render: (ctx) => <RegisteredPanelView latest={latest} id={id} ctx={ctx} />,
  };
}

export function PanelViewsProvider({ views, defaultView, children }: PanelViewsProviderProps) {
  const { register } = useMedaShell().panelViews;
  const registrationId = useId();
  const [latest] = useState(() => createLatestViews(views));

  // Registered again only when the tabs change, not for every new render function.
  const signature = getPanelViewsSignature(views);
  const [registered, setRegistered] = useState(() => ({
    signature,
    views: views.map((view) => registeredView(view, latest)),
  }));
  if (registered.signature !== signature) {
    setRegistered({ signature, views: views.map((view) => registeredView(view, latest)) });
  }

  useLayoutEffect(() => {
    latest.set(views);
  }, [latest, views]);

  useLayoutEffect(() => {
    return register(registrationId, registered.views, defaultView);
  }, [register, registrationId, registered.views, defaultView]);

  return <>{children}</>;
}
