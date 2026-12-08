import React from 'react';
import { RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Something went wrong.',
    };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('App error boundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh bg-[#0B1120] text-[#F1F5F9] flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-3xl bg-[#0E1629] border border-cyan-300/20 p-6 text-center shadow-2xl">
            <h2 className="font-display text-xl font-bold text-cyan-300">
              Connection Issue
            </h2>
            <p className="mt-2 text-sm text-[#94A3B8]">
              Something interrupted the session. Please reload to continue
              playing RajanTigri.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 w-full min-h-[46px] rounded-xl bg-cyan-400 text-[#07101F] font-bold text-sm hover:bg-cyan-300 transition-colors flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reload Game</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
