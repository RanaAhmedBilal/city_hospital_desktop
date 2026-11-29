import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertCircle, RefreshCw, Home, ChevronDown, ChevronUp, Copy, Check, ShieldAlert } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  showDetails: boolean;
  copied: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = {
    hasError: false,
    error: null,
    errorInfo: null,
    showDetails: false,
    copied: false,
  };

  public static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[React ErrorBoundary caught render error]:', error, errorInfo);
    this.setState({ errorInfo });

    // Report client error to Main process centralized logging if available
    // @ts-ignore
    if (typeof window !== 'undefined' && window.api?.reportError) {
      // @ts-ignore
      window.api.reportError({
        message: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack || undefined,
        source: 'React:ErrorBoundary',
        url: window.location.href,
      }).catch((reportErr: any) => {
        console.warn('Failed to send error report to main process:', reportErr);
      });
    }
  }

  private handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
    });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  private handleReload = () => {
    window.location.reload();
  };

  private handleCopyDiagnostic = () => {
    const diagnostic = {
      timestamp: new Date().toISOString(),
      error: {
        name: this.state.error?.name,
        message: this.state.error?.message,
        stack: this.state.error?.stack,
      },
      componentStack: this.state.errorInfo?.componentStack,
      url: window.location.href,
      userAgent: navigator.userAgent,
    };

    navigator.clipboard.writeText(JSON.stringify(diagnostic, null, 2)).then(() => {
      this.setState({ copied: true });
      setTimeout(() => this.setState({ copied: false }), 2000);
    });
  };

  public override render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          style={{
            minHeight: '400px',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2rem',
            backgroundColor: 'var(--bg-main, #0b1120)',
            color: 'var(--text-primary, #f8fafc)',
            fontFamily: 'var(--font-sans, sans-serif)',
          }}
        >
          <div
            style={{
              maxWidth: '640px',
              width: '100%',
              backgroundColor: 'var(--bg-surface, #111827)',
              border: '1px solid rgba(244, 63, 94, 0.3)',
              borderRadius: 'var(--radius-lg, 14px)',
              padding: '2rem',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.5)',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.25rem',
            }}
          >
            {/* Header with Clinical Safety Shield */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '12px',
                  backgroundColor: 'rgba(244, 63, 94, 0.12)',
                  border: '1px solid rgba(244, 63, 94, 0.25)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <ShieldAlert size={28} color="#f43f5e" />
              </div>

              <div>
                <h2
                  style={{
                    fontSize: '1.25rem',
                    fontWeight: 700,
                    color: '#fecdd3',
                    margin: 0,
                    lineHeight: 1.3,
                  }}
                >
                  {this.props.fallbackTitle || 'Clinical Application Error'}
                </h2>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary, #94a3b8)', marginTop: '0.2rem' }}>
                  A UI component encountered an unexpected error while rendering.
                </div>
              </div>
            </div>

            {/* Medical safety notice */}
            <div
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid var(--border-subtle, #1e293b)',
                borderRadius: 'var(--radius-md, 10px)',
                padding: '0.875rem 1rem',
                fontSize: '0.85rem',
                color: 'var(--text-secondary, #94a3b8)',
                lineHeight: 1.5,
              }}
            >
              {this.props.fallbackMessage || (
                <span>
                  <strong>Clinical Data Safety:</strong> Your hospital database and recorded medical data remain safe and uncorrupted. You can try refreshing this section or navigate back to the dashboard.
                </span>
              )}
            </div>

            {/* Primary Action Buttons */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
              <button
                onClick={this.handleReset}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.625rem 1.25rem',
                  backgroundColor: 'var(--primary-600, #0d9488)',
                  border: 'none',
                  borderRadius: 'var(--radius-md, 10px)',
                  color: '#ffffff',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'background-color 0.15s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--primary-500, #14b8a6)')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'var(--primary-600, #0d9488)')}
              >
                <RefreshCw size={16} />
                Try Again
              </button>

              <button
                onClick={this.handleReload}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.625rem 1.25rem',
                  backgroundColor: 'var(--bg-surface-elevated, #1e293b)',
                  border: '1px solid var(--border-default, #334155)',
                  borderRadius: 'var(--radius-md, 10px)',
                  color: 'var(--text-primary, #f8fafc)',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                Reload Window
              </button>
            </div>

            {/* Collapsible Diagnostic Info */}
            <div style={{ marginTop: '0.5rem' }}>
              <button
                onClick={() => this.setState({ showDetails: !this.state.showDetails })}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: 'var(--text-muted, #64748b)',
                  fontSize: '0.8rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  cursor: 'pointer',
                }}
              >
                {this.state.showDetails ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                {this.state.showDetails ? 'Hide technical diagnostics' : 'Show technical diagnostics (for IT Support)'}
              </button>

              {this.state.showDetails && (
                <div
                  style={{
                    marginTop: '0.75rem',
                    padding: '1rem',
                    backgroundColor: '#090d16',
                    border: '1px solid var(--border-subtle, #1e293b)',
                    borderRadius: 'var(--radius-md, 10px)',
                    fontFamily: 'var(--font-mono, monospace)',
                    fontSize: '0.75rem',
                    color: 'var(--text-secondary, #94a3b8)',
                    position: 'relative',
                  }}
                >
                  <button
                    onClick={this.handleCopyDiagnostic}
                    style={{
                      position: 'absolute',
                      top: '0.75rem',
                      right: '0.75rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      padding: '0.25rem 0.6rem',
                      backgroundColor: 'rgba(255, 255, 255, 0.1)',
                      border: '1px solid rgba(255, 255, 255, 0.15)',
                      borderRadius: '4px',
                      color: '#ffffff',
                      fontSize: '0.725rem',
                      cursor: 'pointer',
                    }}
                  >
                    {this.state.copied ? <Check size={12} color="#34d399" /> : <Copy size={12} />}
                    {this.state.copied ? 'Copied' : 'Copy Report'}
                  </button>

                  <div style={{ color: '#f43f5e', fontWeight: 600, marginBottom: '0.5rem' }}>
                    {this.state.error?.name}: {this.state.error?.message}
                  </div>

                  <pre
                    style={{
                      margin: 0,
                      maxHeight: '180px',
                      overflowY: 'auto',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-all',
                      color: 'var(--text-muted, #64748b)',
                    }}
                  >
                    {this.state.error?.stack || 'No stack trace available.'}
                    {this.state.errorInfo?.componentStack}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
