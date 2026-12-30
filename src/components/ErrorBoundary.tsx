import React from 'react';
import { RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Something went wrong.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('LiftTracker ErrorBoundary:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'An unexpected error occurred. Reload to continue.';
      if (this.state.message.toLowerCase().includes('quota exceeded')) {
        friendly =
          'Daily database quota reached. It resets automatically at midnight Pacific.';
      } else if (
        this.state.message.toLowerCase().includes('missing or insufficient permissions')
      ) {
        friendly =
          'Access denied for this request. Sign out and back in, then try again.';
      }

      return (
        <div className="min-h-screen bg-[#0A0B0D] text-[#F4F5F7] flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-2xl bg-[#131519] border border-white/10 p-6 space-y-4">
            <h1 className="font-display text-3xl font-bold tracking-tight">
              LiftTracker paused
            </h1>
            <p className="text-sm text-[#939AA8] leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#C8F135] text-[#0A0B0D] text-sm font-semibold hover:bg-[#D4F755] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
