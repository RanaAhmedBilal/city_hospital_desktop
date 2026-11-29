import { ErrorCode } from './errorCodes';

/**
 * Base Application Error class for domain and operational errors
 */
export class AppError extends Error {
  public readonly code: ErrorCode | string;
  public readonly statusCode: number;
  public readonly details?: any;
  public readonly isOperational: boolean;
  public readonly timestamp: string;

  constructor(
    message: string,
    code: ErrorCode | string = ErrorCode.INTERNAL_ERROR,
    statusCode: number = 500,
    details?: any,
    isOperational: boolean = true
  ) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = isOperational;
    this.timestamp = new Date().toISOString();

    Object.setPrototypeOf(this, new.target.prototype);

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

/**
 * Validation error when user input fails schema or field constraints
 */
export class ValidationError extends AppError {
  constructor(message: string, details?: any) {
    super(message, ErrorCode.VALIDATION_ERROR, 400, details, true);
  }
}

/**
 * Authentication error when request has no token or token is invalid
 */
export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication required. Please log in.') {
    super(message, ErrorCode.UNAUTHENTICATED, 401, undefined, true);
  }
}

/**
 * Authorization error when current user lacks required role/permission
 */
export class ForbiddenError extends AppError {
  constructor(message: string = 'Access denied. You do not have permission for this action.') {
    super(message, ErrorCode.FORBIDDEN, 403, undefined, true);
  }
}

/**
 * Not found error when a requested patient, visit, invoice or entity does not exist
 */
export class NotFoundError extends AppError {
  constructor(message: string = 'The requested resource was not found.') {
    super(message, ErrorCode.NOT_FOUND, 404, undefined, true);
  }
}

/**
 * Conflict error when a unique constraint or duplicate record is encountered
 */
export class ConflictError extends AppError {
  constructor(message: string, details?: any) {
    super(message, ErrorCode.CONFLICT, 409, details, true);
  }
}

/**
 * Business rule violation (e.g. finalizing already finalized invoice, discharging unpaid visit without waiver)
 */
export class BusinessRuleError extends AppError {
  constructor(message: string, details?: any) {
    super(message, ErrorCode.BUSINESS_RULE_VIOLATION, 422, details, true);
  }
}

/**
 * Database error from persistence layer (Prisma, PostgreSQL)
 */
export class DatabaseError extends AppError {
  constructor(message: string = 'A database error occurred while processing the request.', details?: any) {
    super(message, ErrorCode.DATABASE_ERROR, 500, details, true);
  }
}

/**
 * Internal system or unexpected programming error
 */
export class InternalServerError extends AppError {
  constructor(message: string = 'An unexpected internal error occurred. Please contact IT support.', details?: any) {
    super(message, ErrorCode.INTERNAL_ERROR, 500, details, false);
  }
}
