import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { buildReport, clearSession } from '../session';
import { useGame } from '../store';

interface State {
  error: Error | null;
  copied: boolean;
}

/** Bắt lỗi giao diện: thay vì trang trắng, cho người chơi sao chép báo cáo lỗi kèm dữ liệu ván. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  override state: State = { error: null, copied: false };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Lỗi giao diện', error, info.componentStack);
  }

  private copy = async () => {
    const { game, session, log } = useGame.getState();
    const err = this.state.error;
    try {
      await navigator.clipboard.writeText(
        buildReport({
          note: '',
          session,
          game,
          log,
          error: `${err?.message}\n${err?.stack ?? ''}`,
        }),
      );
      this.setState({ copied: true });
    } catch {
      // bỏ qua
    }
  };

  override render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="setup">
        <h1>Ối, game gặp lỗi</h1>
        <p>
          Xin lỗi bạn! Bấm nút dưới để sao chép báo cáo lỗi rồi gửi cho đội làm game, giúp tụi mình
          sửa nhanh.
        </p>
        <p className="muted">{this.state.error.message}</p>
        <div className="btns">
          <button className="primary" onClick={this.copy}>
            {this.state.copied ? 'Đã sao chép ✓' : 'Sao chép báo cáo lỗi'}
          </button>
          <button onClick={() => location.reload()}>Tải lại và chơi tiếp</button>
          <button
            className="subtle"
            onClick={() => {
              clearSession();
              location.reload();
            }}
          >
            Bỏ ván này
          </button>
        </div>
      </div>
    );
  }
}
