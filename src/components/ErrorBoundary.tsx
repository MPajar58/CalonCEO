import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  public state: State = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Terjadi kesalahan pada aplikasi.' };
  }

  public componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught:', error);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen w-screen items-center justify-center bg-[#081d1a] p-6 text-[#f5f3ee]">
          <div className="hud-surface max-w-md rounded-2xl p-6 text-center">
            <h2 className="font-display text-2xl font-bold text-[#f2b84b]">Ups, Ada Kendala</h2>
            <p className="mt-2 text-sm text-[#cbd6d3] break-words">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-5 rounded-xl bg-[#f2b84b] px-5 py-2.5 text-sm font-semibold text-[#081d1a] transition hover:bg-[#f6ca73]"
            >
              Muat Ulang Game
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
