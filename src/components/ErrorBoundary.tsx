import React from 'react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#020617] flex items-center justify-center p-6">
          <div className="max-w-lg w-full mercury-card rounded-xl p-8">
            <h2 className="text-xl font-bold text-[#E8E8ED]">Something went wrong</h2>
            <p className="mt-2 text-sm text-[#94A3B8]">
              We encountered an error while loading your workspace. Please refresh the page or sign in again.
            </p>
            <p className="mt-4 p-3 bg-[#020617] border border-[#C0C0C8]/15 rounded-lg text-xs font-mono text-[#94A3B8] break-all">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-lg mercury-btn cursor-pointer"
            >
              Reload Application
              <span className="btn-arrow" aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
