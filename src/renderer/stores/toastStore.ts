import { create } from 'zustand';

export type ToastType = 'error' | 'warning' | 'success' | 'info';

export interface ToastItem {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  details?: string | Record<string, any>;
  duration?: number; // ms, 0 for sticky
  createdAt: number;
  action?: {
    label: string;
    onClick: () => void;
  };
}

interface ToastState {
  toasts: ToastItem[];
  addToast: (toast: Omit<ToastItem, 'id' | 'createdAt'>) => string;
  dismissToast: (id: string) => void;
  clearAll: () => void;
}

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],

  addToast: (toast) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const newToast: ToastItem = {
      ...toast,
      id,
      createdAt: Date.now(),
      duration: toast.duration !== undefined ? toast.duration : (toast.type === 'error' ? 6000 : 4000),
    };

    set((state) => ({
      // Keep up to 6 most recent toasts to avoid viewport overflow
      toasts: [...state.toasts.slice(-5), newToast],
    }));

    if (newToast.duration && newToast.duration > 0) {
      setTimeout(() => {
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        }));
      }, newToast.duration);
    }

    return id;
  },

  dismissToast: (id: string) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },

  clearAll: () => {
    set({ toasts: [] });
  },
}));

/**
 * Convenient toast API callable from anywhere in the React app or outside React
 */
export const toast = {
  error: (message: string, options?: { title?: string; details?: any; duration?: number }) => {
    return useToastStore.getState().addToast({
      type: 'error',
      title: options?.title || 'Action Failed',
      message,
      details: options?.details,
      duration: options?.duration ?? 6000,
    });
  },

  warning: (message: string, options?: { title?: string; details?: any; duration?: number }) => {
    return useToastStore.getState().addToast({
      type: 'warning',
      title: options?.title || 'Notice',
      message,
      details: options?.details,
      duration: options?.duration ?? 5000,
    });
  },

  success: (message: string, options?: { title?: string; duration?: number }) => {
    return useToastStore.getState().addToast({
      type: 'success',
      title: options?.title || 'Success',
      message,
      duration: options?.duration ?? 4000,
    });
  },

  info: (message: string, options?: { title?: string; duration?: number }) => {
    return useToastStore.getState().addToast({
      type: 'info',
      title: options?.title || 'Information',
      message,
      duration: options?.duration ?? 4000,
    });
  },

  dismiss: (id: string) => {
    useToastStore.getState().dismissToast(id);
  },

  clear: () => {
    useToastStore.getState().clearAll();
  },
};
