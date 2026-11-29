import { useAuthStore } from '../stores/authStore';
import { toast } from '../stores/toastStore';
import { IpcResponse, ErrorCode } from '../../shared/errors';

export interface InvokeIpcOptions {
  /**
   * Automatically display an error toast notification if the operation fails.
   * Defaults to false for backward compatibility with pages that manage their own UI error state,
   * but can be passed true or enabled per-call.
   */
  showErrorToast?: boolean;

  /**
   * Custom title for error toast notification.
   */
  errorTitle?: string;

  /**
   * Override error message displayed to the user in the toast.
   */
  customErrorMessage?: string;

  /**
   * Optional success toast message to display if the IPC invocation succeeds.
   */
  successMessage?: string;
}

/**
 * Safe Centralized IPC Caller that communicates with the Electron Preload Bridge.
 * Automatically catches authentication expirations, displays centralized toasts,
 * and standardizes error responses.
 */
export async function invokeIpc<T = any>(
  channel: string,
  payload?: any,
  options?: InvokeIpcOptions
): Promise<IpcResponse<T>> {
  const showErrorToast = options?.showErrorToast ?? false;

  // Check if Desktop Preload API is available
  // @ts-ignore
  if (typeof window !== 'undefined' && window.api?.invoke) {
    try {
      // @ts-ignore
      const res: IpcResponse<T> = await window.api.invoke<T>(channel, payload);

      if (!res.success) {
        const errorMsg = res.error || 'An unexpected error occurred.';
        const isAuthError =
          res.code === ErrorCode.UNAUTHENTICATED ||
          res.code === ErrorCode.SESSION_EXPIRED ||
          errorMsg.includes('Authentication required') ||
          errorMsg.includes('Please log in');

        const isForbidden =
          res.code === ErrorCode.FORBIDDEN ||
          errorMsg.includes('Forbidden') ||
          errorMsg.includes('Access denied');

        // Centralized session handling
        if (isAuthError) {
          useAuthStore.getState().logout();
          toast.warning('Your session has expired. Please log in again.', {
            title: 'Session Expired',
          });
          return res;
        }

        if (isForbidden && showErrorToast) {
          toast.error(errorMsg, {
            title: 'Access Denied',
            details: res.details,
          });
          return res;
        }

        if (showErrorToast) {
          toast.error(options?.customErrorMessage || errorMsg, {
            title: options?.errorTitle || 'Operation Failed',
            details: res.details,
          });
        }
      } else if (options?.successMessage) {
        toast.success(options.successMessage);
      }

      return res;
    } catch (err: any) {
      const fallbackMsg = err?.message || 'Failed to dispatch desktop IPC call.';
      console.error(`[IPC Call Error: ${channel}]`, err);

      if (showErrorToast) {
        toast.error(options?.customErrorMessage || fallbackMsg, {
          title: options?.errorTitle || 'System Error',
          details: err,
        });
      }

      return {
        success: false,
        error: fallbackMsg,
        code: ErrorCode.INTERNAL_ERROR,
        timestamp: new Date().toISOString(),
      };
    }
  }

  const unavailableMsg = 'Desktop IPC bridge is unavailable.';
  console.warn(`[IPC Fallback] window.api is not available for channel "${channel}".`);

  if (showErrorToast) {
    toast.error(unavailableMsg, {
      title: 'Bridge Unavailable',
    });
  }

  return {
    success: false,
    error: unavailableMsg,
    code: ErrorCode.NETWORK_ERROR,
    timestamp: new Date().toISOString(),
  };
}
