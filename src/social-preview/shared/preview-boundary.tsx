'use client';

import { Component, type ReactNode } from 'react';

/**
 * Keeps a preview that cannot be loaded (offline, or a chunk that a new release
 * replaced) or drawn from taking the page down with it.
 */
export class PreviewBoundary extends Component<
  { children: ReactNode; fallback: (retry: () => void) => ReactNode; onRetry: () => void },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  retry = () => {
    this.props.onRetry();
    this.setState({ failed: false });
  };

  render() {
    return this.state.failed ? this.props.fallback(this.retry) : this.props.children;
  }
}
