import React from 'react';

interface Props {
  label: string;
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
}

/**
 * Keeps a single broken visualizer (WebGL / Canvas / audio) from blanking
 * the entire page. Renders a quiet placeholder for that section instead.
 */
export class SectionErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error(`[${this.props.label}] failed to render:`, error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="status"
          className="w-full min-h-[200px] flex items-center justify-center p-6 text-center text-xs text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-900"
        >
          {this.props.label} couldn’t load on this device.
        </div>
      );
    }
    return this.props.children;
  }
}
