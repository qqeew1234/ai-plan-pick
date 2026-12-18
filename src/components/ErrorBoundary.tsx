import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

const COPY = {
  en: {
    title: 'Something went wrong',
    body: 'The page hit an unexpected error. Reload to try again.',
    action: 'Reload',
  },
  ko: {
    title: '문제가 발생했습니다',
    body: '예기치 않은 오류가 발생했습니다. 새로고침해 다시 시도해 주세요.',
    action: '새로고침',
  },
} as const;

function detectLang(): 'en' | 'ko' {
  try {
    return localStorage.getItem('aiplanpick-lang') === 'ko' ? 'ko' : 'en';
  } catch {
    return 'en';
  }
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[AiPlanPick] Unhandled UI error', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    const copy = COPY[detectLang()];
    return (
      <div
        role="alert"
        className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center"
      >
        <h1 className="text-[22px] font-extrabold text-[var(--text-primary)]">{copy.title}</h1>
        <p className="max-w-[60ch] text-sm text-[var(--text-muted)]">{copy.body}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="min-h-10 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent-winner)]"
        >
          {copy.action}
        </button>
      </div>
    );
  }
}
