import { toast } from '../stores/toastStore';

/**
 * Initializes global browser error listeners for the Electron renderer process.
 * Intercepts uncaught script errors and unhandled promise rejections.
 */
export function initGlobalErrorHandlers() {
  if (typeof window === 'undefined') return;

  // Prevent duplicate initialization
  if ((window as any).__GLOBAL_ERROR_HANDLERS_INITIALIZED__) return;
  (window as any).__GLOBAL_ERROR_HANDLERS_INITIALIZED__ = true;

  window.addEventListener('error', (event: ErrorEvent) => {
    // Benign browser notification or ResizeObserver warnings can be safely ignored
    if (event.message?.includes('ResizeObserver loop completed with undelivered notifications')) {
      return;
    }

    console.error('[Global Uncaught Error]', {
      message: event.message,
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
      error: event.error,
    });

    // Notify user via centralized toast
    toast.error(event.message || 'An unexpected runtime error occurred.', {
      title: 'Application Error',
      details: {
        filename: event.filename,
        line: event.lineno,
        column: event.colno,
        stack: event.error?.stack,
      },
    });

    // Report to main process
    // @ts-ignore
    if (window.api?.reportError) {
      // @ts-ignore
      window.api.reportError({
        message: event.message || 'Uncaught window error',
        stack: event.error?.stack,
        source: `${event.filename}:${event.lineno}:${event.colno}`,
        url: window.location.href,
      });
    }
  });

  window.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
    const reason = event.reason;
    const errorMessage =
      reason instanceof Error
        ? reason.message
        : typeof reason === 'string'
        ? reason
        : 'Unhandled asynchronous rejection occurred.';

    console.error('[Global Unhandled Rejection]', reason);

    toast.error(errorMessage, {
      title: 'Asynchronous Error',
      details: reason instanceof Error ? { stack: reason.stack } : reason,
    });

    // Report to main process
    // @ts-ignore
    if (window.api?.reportError) {
      // @ts-ignore
      window.api.reportError({
        message: errorMessage,
        stack: reason instanceof Error ? reason.stack : undefined,
        source: 'window:unhandledrejection',
        url: window.location.href,
      });
    }
  });
}
