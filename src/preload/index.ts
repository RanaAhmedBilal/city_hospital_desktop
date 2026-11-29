import { contextBridge, ipcRenderer } from 'electron';
import { IpcResponse } from '../shared/errors';

// In-memory secure closure state (never persisted to unencrypted localStorage on disk)
let activeSessionToken: string | null = null;
let activeSessionUser: any = null;

const api = {
  // Generic invoker with session token propagation from in-memory state
  invoke: async <T = any>(channel: string, payload?: any): Promise<IpcResponse<T>> => {
    try {
      return await ipcRenderer.invoke(channel, { token: activeSessionToken, payload });
    } catch (err: any) {
      return {
        success: false,
        error: err?.message || 'IPC invocation failed.',
        code: 'IPC_DISPATCH_ERROR',
        timestamp: new Date().toISOString(),
      };
    }
  },

  // Centralized client-to-main error reporting
  reportError: async (errorInfo: { message: string; stack?: string; componentStack?: string; source?: string; url?: string }) => {
    try {
      return await ipcRenderer.invoke('system:report-error', { token: activeSessionToken, payload: errorInfo });
    } catch (err) {
      console.error('[Preload: Failed to report error to main]', err);
    }
  },

  // Auth Helper
  login: async (credentials: any) => {
    const res = await ipcRenderer.invoke('auth:login', { payload: credentials });
    if (res.success && res.data?.token) {
      activeSessionToken = res.data.token;
      activeSessionUser = res.data.user;
    }
    return res;
  },

  logout: async () => {
    if (activeSessionToken) {
      await ipcRenderer.invoke('auth:logout', { token: activeSessionToken });
    }
    activeSessionToken = null;
    activeSessionUser = null;
  },

  getCurrentUser: () => {
    return activeSessionUser;
  },

  getToken: () => {
    return activeSessionToken;
  },
};

export type ElectronApi = typeof api;

contextBridge.exposeInMainWorld('api', api);
