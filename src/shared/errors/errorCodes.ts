/**
 * Standardized Application Error Codes across Main and Renderer processes
 */
export enum ErrorCode {
  // Input & Validation
  BAD_REQUEST = 'BAD_REQUEST',
  VALIDATION_ERROR = 'VALIDATION_ERROR',

  // Authentication & Authorization
  UNAUTHENTICATED = 'UNAUTHENTICATED',
  FORBIDDEN = 'FORBIDDEN',
  SESSION_EXPIRED = 'SESSION_EXPIRED',

  // Resource & State
  NOT_FOUND = 'NOT_FOUND',
  CONFLICT = 'CONFLICT',
  ALREADY_EXISTS = 'ALREADY_EXISTS',
  BUSINESS_RULE_VIOLATION = 'BUSINESS_RULE_VIOLATION',

  // Infrastructure & Persistence
  DATABASE_ERROR = 'DATABASE_ERROR',
  DATABASE_CONNECTION_ERROR = 'DATABASE_CONNECTION_ERROR',
  TRANSACTION_FAILED = 'TRANSACTION_FAILED',
  NETWORK_ERROR = 'NETWORK_ERROR',
  PRINT_ERROR = 'PRINT_ERROR',

  // System & Unexpected
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  RENDERER_CRASH = 'RENDERER_CRASH',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

export interface IpcResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  code?: ErrorCode | string;
  details?: any;
  timestamp?: string;
}

export type ApiResponse<T = any> = IpcResponse<T>;
