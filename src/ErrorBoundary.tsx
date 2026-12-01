import { Component, type ErrorInfo, type ReactNode } from 'react';

/** Last-resort screen for unexpected render errors in production. Kept dependency-free (no i18n store). */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error, info: ErrorInfo) {
    // Hook for a future error-reporting service (do not send message contents or tokens).
    console.error('Unhandled UI error', error, info.componentStack);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    const bn = document.documentElement.lang === 'bn';
    return (
      <div role="alert" style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center', fontFamily: 'system-ui, sans-serif' }}>
        <div style={{ maxWidth: 360 }}>
          <h1 style={{ fontSize: 22, marginBottom: 8 }}>{bn ? 'কিছু একটা ভুল হয়েছে' : 'Something went wrong'}</h1>
          <p style={{ marginBottom: 16, color: '#52626b' }}>{bn ? 'অ্যাপটি আবার লোড করুন। আপনার ড্রাফট সংরক্ষিত আছে।' : 'Reload the app to continue. Your drafts are saved.'}</p>
          <button type="button" onClick={() => location.assign('/chats')} style={{ minHeight: 44, padding: '0 20px', borderRadius: 12, border: 0, background: '#0F5C6E', color: '#fff', fontWeight: 700 }}>
            {bn ? 'আবার লোড করুন' : 'Reload'}
          </button>
        </div>
      </div>
    );
  }
}
