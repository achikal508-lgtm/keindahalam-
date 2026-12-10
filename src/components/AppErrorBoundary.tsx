import React from 'react';

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  AppErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: unknown): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error instanceof Error ? error.message : String(error)
    };
  }

  componentDidCatch(error: unknown) {
    console.error('AppErrorBoundary caught an error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6 font-sans">
          <div className="max-w-md w-full rounded-2xl border border-amber-400/30 bg-slate-900 p-6 text-center space-y-4 shadow-2xl">
            <h1 className="text-lg font-bold text-amber-300">
              Terjadi Gangguan Saat Memuat Aplikasi
            </h1>
            <p className="text-xs text-slate-300 leading-relaxed">
              Pastikan browser mendukung WebGL dan koneksi internet stabil, lalu muat ulang halaman.
            </p>
            {this.state.errorMessage && (
              <p className="text-[11px] text-rose-300 bg-rose-950/50 border border-rose-500/20 rounded-lg p-2.5 break-words">
                {this.state.errorMessage}
              </p>
            )}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer transition-colors"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
