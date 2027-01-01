import React from 'react';
import { AlertTriangle, RotateCcw, Trash2 } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode; resetKey?: string },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode; resetKey?: string }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error instanceof Error ? error.message : 'خطای غیرمنتظره در رندر صفحه',
    };
  }

  componentDidUpdate(prevProps: { resetKey?: string }) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  handleClearStorageAndRetry = () => {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('topdown_')) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    } catch {
      // ignore storage errors
    }
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex-1 flex items-center justify-center p-6 bg-[#F4F6F9]">
          <div className="max-w-md w-full bg-white border border-[#DDE2EA] rounded-2xl p-6 text-center space-y-4 shadow-sm">
            <div className="w-12 h-12 mx-auto rounded-xl bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base font-extrabold text-[#181C26]">
                خطایی در نمایش این بخش رخ داد
              </h2>
              <p className="text-xs text-[#5A6275] leading-relaxed">
                می‌توانید دوباره تلاش کنید یا در صورت تداوم خطا، تنظیمات ذخیره‌شده را بازنشانی نمایید.
              </p>
              {this.state.errorMessage && (
                <p
                  dir="ltr"
                  className="mt-2 px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] font-mono text-[11px] text-[#64748B] truncate"
                >
                  {this.state.errorMessage}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={this.handleRetry}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#E85D2A] hover:bg-[#D14E1E] rounded-lg transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>تلاش مجدد</span>
              </button>
              <button
                type="button"
                onClick={this.handleClearStorageAndRetry}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#3D4556] bg-[#F4F6F9] hover:bg-[#E8ECF3] border border-[#DDE2EA] rounded-lg transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>بازنشانی تنظیمات ذخیره</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
