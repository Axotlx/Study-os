import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('StudyOS ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--bg)] p-6 text-[var(--text)]">
          <div className="max-w-md w-full rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 hc-border">
            <h1 className="text-lg font-display font-semibold text-[var(--text)]">
              StudyOS encountered an issue
            </h1>
            <p className="text-sm text-[var(--muted)]">
              Your local workspace remains safe. Reload the application to recover.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium rounded-[var(--radius-sm)] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)]"
            >
              Reload StudyOS
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
