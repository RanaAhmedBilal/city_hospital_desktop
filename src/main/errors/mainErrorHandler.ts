import { ZodError } from 'zod';
import {
  AppError,
  ErrorCode,
  IpcResponse,
  ValidationError,
  AuthenticationError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  InternalServerError,
} from '../../shared/errors';
import { isPrismaError, mapPrismaError } from './prismaErrorMapper';

export interface NormalizedErrorInfo {
  message: string;
  code: string;
  statusCode: number;
  details?: any;
  isOperational: boolean;
  timestamp: string;
}

/**
 * Normalizes any error (AppError, Zod, Prisma, native Error, string) into a structured format
 */
export function normalizeError(err: unknown, context: string = 'System'): NormalizedErrorInfo {
  const timestamp = new Date().toISOString();

  // 1. Already an AppError instance
  if (err instanceof AppError) {
    return {
      message: err.message,
      code: err.code,
      statusCode: err.statusCode,
      details: err.details,
      isOperational: err.isOperational,
      timestamp: err.timestamp || timestamp,
    };
  }

  // 2. Prisma database exceptions
  if (isPrismaError(err)) {
    const mapped = mapPrismaError(err);
    return {
      message: mapped.message,
      code: mapped.code,
      statusCode: mapped.statusCode,
      details: mapped.details,
      isOperational: mapped.isOperational,
      timestamp,
    };
  }

  // 3. Zod schema validation errors
  if (err instanceof ZodError) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of err.issues) {
      const path = issue.path.join('.') || '_global';
      if (!fieldErrors[path]) {
        fieldErrors[path] = [];
      }
      fieldErrors[path].push(issue.message);
    }
    const message = err.issues.map((i) => i.message).join(', ') || 'Validation failed.';
    return {
      message,
      code: ErrorCode.VALIDATION_ERROR,
      statusCode: 400,
      details: { fieldErrors, issues: err.issues },
      isOperational: true,
      timestamp,
    };
  }

  // 4. Standard native Error with pattern matching
  if (err instanceof Error) {
    const msg = err.message || 'An unexpected error occurred.';

    if (msg.includes('Authentication required') || msg.includes('Please log in') || msg.includes('Invalid credentials')) {
      return {
        message: msg,
        code: ErrorCode.UNAUTHENTICATED,
        statusCode: 401,
        isOperational: true,
        timestamp,
      };
    }

    if (msg.includes('Forbidden') || msg.includes('Access denied') || msg.includes('Insufficient permissions')) {
      return {
        message: msg,
        code: ErrorCode.FORBIDDEN,
        statusCode: 403,
        isOperational: true,
        timestamp,
      };
    }

    if (msg.toLowerCase().includes('not found')) {
      return {
        message: msg,
        code: ErrorCode.NOT_FOUND,
        statusCode: 404,
        isOperational: true,
        timestamp,
      };
    }

    if (msg.toLowerCase().includes('already exists') || msg.toLowerCase().includes('already registered')) {
      return {
        message: msg,
        code: ErrorCode.CONFLICT,
        statusCode: 409,
        isOperational: true,
        timestamp,
      };
    }

    // Uncaught / general runtime error
    return {
      message: msg,
      code: ErrorCode.INTERNAL_ERROR,
      statusCode: 500,
      details: process.env.NODE_ENV === 'development' ? { stack: err.stack } : undefined,
      isOperational: false,
      timestamp,
    };
  }

  // 5. Plain string or unknown object
  const fallbackMessage = typeof err === 'string' ? err : 'An unexpected error occurred.';
  return {
    message: fallbackMessage,
    code: ErrorCode.UNKNOWN_ERROR,
    statusCode: 500,
    details: typeof err === 'object' ? err : undefined,
    isOperational: false,
    timestamp,
  };
}

/**
 * Formats a normalized error into a clean IpcResponse
 */
export function formatIpcErrorResponse(normalized: NormalizedErrorInfo): IpcResponse {
  return {
    success: false,
    error: normalized.message,
    code: normalized.code,
    details: normalized.details,
    timestamp: normalized.timestamp,
  };
}

/**
 * Centralized logging for main process errors
 */
export function logMainError(context: string, err: unknown, metadata?: Record<string, any>) {
  const normalized = normalizeError(err, context);
  const time = new Date().toLocaleTimeString();

  if (normalized.isOperational) {
    console.warn(`[${time}] [WARN] [${context}] (${normalized.code}): ${normalized.message}`);
  } else {
    console.error(`[${time}] [ERROR] [${context}] (${normalized.code}): ${normalized.message}`);
    if (err instanceof Error && err.stack) {
      console.error(err.stack);
    }
  }

  if (metadata && Object.keys(metadata).length > 0) {
    console.debug(`[${time}] [DEBUG] [${context}] Metadata:`, metadata);
  }
}

/**
 * Setup process-level error handlers to prevent silent crashes and log unhandled exceptions
 */
export function setupProcessErrorHandlers() {
  process.on('uncaughtException', (err: Error) => {
    console.error('[FATAL: Uncaught Exception in Main Process]', {
      name: err.name,
      message: err.message,
      stack: err.stack,
      timestamp: new Date().toISOString(),
    });
  });

  process.on('unhandledRejection', (reason: any) => {
    console.error('[FATAL: Unhandled Promise Rejection in Main Process]', {
      reason: reason instanceof Error ? { name: reason.name, message: reason.message, stack: reason.stack } : reason,
      timestamp: new Date().toISOString(),
    });
  });
}
