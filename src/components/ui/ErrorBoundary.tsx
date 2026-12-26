import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Đã xảy ra lỗi giao diện.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('UI ErrorBoundary:', error, info);
  }

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#030712] p-6 text-white">
        <div className="w-full max-w-md rounded-2xl border border-white/[0.1] bg-[#080D22] p-6 text-center">
          <h2 className="text-lg font-bold text-[#00f0ff]">Có sự cố tạm thời</h2>
          <p className="mt-2 text-xs text-slate-400">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-xl bg-[#00f0ff] px-4 py-2 text-xs font-bold text-[#030712]"
          >
            Tải lại trang
          </button>
        </div>
      </div>
    );
  }
}
