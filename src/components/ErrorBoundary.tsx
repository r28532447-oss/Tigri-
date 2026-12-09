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
        <div className="min-h-dvh bg-[#09090B] text-[#F4EFE6] flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-3xl bg-[#141418] border border-[#EAE1D0]/25 p-6 text-center shadow-2xl">
            <h2 className="font-display text-xl font-bold text-[#F4EFE6]">
              Connection Issue
            </h2>
            <p className="mt-2 text-sm text-[#B8B0A2]">
              Something interrupted the session. Please reload to continue
              playing RajanTigri.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 w-full min-h-[46px] rounded-xl bg-gradient-to-r from-[#F6F1E7] to-[#E5DAC5] text-[#111114] font-bold text-sm hover:from-[#FAF7F0] hover:to-[#EDE4D2] transition-colors flex items-center justify-center gap-2"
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
