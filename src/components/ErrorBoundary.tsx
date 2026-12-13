import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen max-w-md mx-auto bg-surface glass-backdrop flex flex-col items-center justify-center p-gutter-xl text-center">
          <div className="glass-card border border-outline rounded-xl p-gutter-xl flex flex-col items-center gap-gutter-md">
            <span className="w-12 h-12 rounded-full bg-neon-lime-container text-on-neon-lime-container flex items-center justify-center">
              <span className="material-symbols-outlined text-headline-md">error</span>
            </span>
            <h2 className="font-headline text-headline-md text-on-surface">
              Something went wrong
            </h2>
            <p className="font-body text-body-sm text-on-surface-secondary break-words max-w-xs">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-gutter-xl py-gutter-sm rounded-full bg-neon-lime text-on-neon-lime font-label text-label-lg"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
