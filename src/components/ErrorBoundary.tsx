import { Component, type ErrorInfo, type ReactNode } from 'react';

type Props = { children: ReactNode; resetKey?: unknown };
type State = { error: Error | null };

/** Catches crashes inside a tab so one broken screen never blanks the whole app. */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI error:', error, info.componentStack);
  }

  componentDidUpdate(prev: Props) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  render() {
    if (!this.state.error) return this.props.children;
    const isChunkError = /Loading chunk|dynamically imported module|Failed to fetch/i.test(this.state.error.message);
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
        <h3 className="text-lg font-bold text-red-700">Đã xảy ra lỗi khi hiển thị trang này</h3>
        <p className="mt-2 text-sm text-red-600">
          {isChunkError
            ? 'Ứng dụng vừa được cập nhật. Vui lòng tải lại trang.'
            : 'Vui lòng thử lại. Nếu lỗi vẫn còn, hãy tải lại trang.'}
        </p>
        <div className="mt-4 flex justify-center gap-3">
          <button
            onClick={() => this.setState({ error: null })}
            className="rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
          >
            Thử lại
          </button>
          <button
            onClick={() => window.location.reload()}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
          >
            Tải lại trang
          </button>
        </div>
      </div>
    );
  }
}
