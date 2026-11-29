import {
  AppError,
  ConflictError,
  DatabaseError,
  NotFoundError,
  ValidationError,
  ErrorCode,
} from '../../shared/errors';

/**
 * Checks if the given error object looks like a Prisma error
 */
export function isPrismaError(err: any): boolean {
  if (!err || typeof err !== 'object') return false;
  return (
    err.name === 'PrismaClientKnownRequestError' ||
    err.name === 'PrismaClientUnknownRequestError' ||
    err.name === 'PrismaClientRustPanicError' ||
    err.name === 'PrismaClientInitializationError' ||
    err.name === 'PrismaClientValidationError' ||
    (typeof err.code === 'string' && err.code.startsWith('P'))
  );
}

/**
 * Maps raw Prisma database exceptions into user-friendly clinical domain errors
 */
export function mapPrismaError(err: any): AppError {
  if (!isPrismaError(err)) {
    return new DatabaseError(err?.message || 'Database error occurred.', { raw: err });
  }

  const code = err.code as string | undefined;
  const meta = err.meta as Record<string, any> | undefined;

  switch (code) {
    case 'P2002': {
      // Unique constraint failed
      const target = meta?.target;
      const fields = Array.isArray(target)
        ? target.join(', ')
        : typeof target === 'string'
        ? target
        : 'unique field';
      return new ConflictError(
        `A record with this ${fields} already exists in the system. Duplicate records are not allowed.`,
        { code, fields, target }
      );
    }

    case 'P2025': {
      // Record not found
      const cause = meta?.cause || 'The requested record was not found or has already been removed.';
      return new NotFoundError(cause);
    }

    case 'P2003': {
      // Foreign key constraint failed
      const field = meta?.field_name || 'related record';
      return new ConflictError(
        `Cannot complete action: referenced ${field} does not exist or is linked to other clinical records.`,
        { code, field }
      );
    }

    case 'P2014': {
      // Required relation violation
      return new ConflictError(
        'The requested update violates a required relationship between clinical records.',
        { code, meta }
      );
    }

    case 'P1000':
    case 'P1001':
    case 'P1002':
    case 'P1003':
    case 'P1017': {
      // Database connection issues
      return new AppError(
        'Hospital database server is currently unreachable. Please check the network connection or contact IT.',
        ErrorCode.DATABASE_CONNECTION_ERROR,
        503,
        { code }
      );
    }

    default: {
      if (err.name === 'PrismaClientValidationError') {
        return new ValidationError(
          'Database validation error: Invalid data or missing required fields provided.',
          { code }
        );
      }
      return new DatabaseError(
        'A database error occurred while processing the request.',
        { code }
      );
    }
  }
}
