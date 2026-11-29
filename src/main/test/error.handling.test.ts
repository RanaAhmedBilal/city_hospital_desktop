import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import {
  AppError,
  ErrorCode,
  ValidationError,
  AuthenticationError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  DatabaseError,
} from '../../shared/errors';
import { mapPrismaError, isPrismaError } from '../errors/prismaErrorMapper';
import { normalizeError, formatIpcErrorResponse } from '../errors/mainErrorHandler';

describe('Centralized Error Handling - Shared Classes', () => {
  it('instantiates AppError with correct defaults', () => {
    const err = new AppError('Something failed');
    expect(err.message).toBe('Something failed');
    expect(err.code).toBe(ErrorCode.INTERNAL_ERROR);
    expect(err.statusCode).toBe(500);
    expect(err.isOperational).toBe(true);
    expect(err.timestamp).toBeDefined();
  });

  it('instantiates ValidationError with 400 and field details', () => {
    const err = new ValidationError('Invalid patient data', { mrn: 'MRN is required' });
    expect(err.message).toBe('Invalid patient data');
    expect(err.code).toBe(ErrorCode.VALIDATION_ERROR);
    expect(err.statusCode).toBe(400);
    expect(err.details).toEqual({ mrn: 'MRN is required' });
    expect(err.isOperational).toBe(true);
  });

  it('instantiates AuthenticationError and ForbiddenError with correct codes', () => {
    const authErr = new AuthenticationError();
    expect(authErr.statusCode).toBe(401);
    expect(authErr.code).toBe(ErrorCode.UNAUTHENTICATED);

    const forbidErr = new ForbiddenError();
    expect(forbidErr.statusCode).toBe(403);
    expect(forbidErr.code).toBe(ErrorCode.FORBIDDEN);
  });

  it('instantiates ConflictError and NotFoundError', () => {
    const notFound = new NotFoundError('Patient not found');
    expect(notFound.statusCode).toBe(404);
    expect(notFound.code).toBe(ErrorCode.NOT_FOUND);

    const conflict = new ConflictError('MRN already exists');
    expect(conflict.statusCode).toBe(409);
    expect(conflict.code).toBe(ErrorCode.CONFLICT);
  });
});

describe('Centralized Error Handling - Prisma Error Mapper', () => {
  it('correctly detects and maps P2002 unique constraint violation', () => {
    const prismaErr = {
      name: 'PrismaClientKnownRequestError',
      code: 'P2002',
      meta: { target: ['nic'] },
    };

    expect(isPrismaError(prismaErr)).toBe(true);
    const mapped = mapPrismaError(prismaErr);
    expect(mapped.code).toBe(ErrorCode.CONFLICT);
    expect(mapped.message).toContain('nic');
    expect(mapped.message).toContain('already exists');
  });

  it('correctly maps P2025 record not found', () => {
    const prismaErr = {
      name: 'PrismaClientKnownRequestError',
      code: 'P2025',
      meta: { cause: 'Record to update not found.' },
    };

    const mapped = mapPrismaError(prismaErr);
    expect(mapped.code).toBe(ErrorCode.NOT_FOUND);
    expect(mapped.message).toContain('Record to update not found');
  });

  it('correctly maps P1001 database connection failure', () => {
    const prismaErr = {
      name: 'PrismaClientInitializationError',
      code: 'P1001',
    };

    const mapped = mapPrismaError(prismaErr);
    expect(mapped.code).toBe(ErrorCode.DATABASE_CONNECTION_ERROR);
    expect(mapped.statusCode).toBe(503);
    expect(mapped.message).toContain('database server is currently unreachable');
  });
});

describe('Centralized Error Handling - Main Process Normalizer', () => {
  it('normalizes Zod schema validation errors with field breakdowns', () => {
    const TestSchema = z.object({
      name: z.string().min(2, 'Name is too short'),
      age: z.number().min(0, 'Age cannot be negative'),
    });

    const parseResult = TestSchema.safeParse({ name: 'A', age: -5 });
    expect(parseResult.success).toBe(false);

    if (!parseResult.success) {
      const normalized = normalizeError(parseResult.error, 'TestValidation');
      expect(normalized.code).toBe(ErrorCode.VALIDATION_ERROR);
      expect(normalized.statusCode).toBe(400);
      expect(normalized.details.fieldErrors.name).toContain('Name is too short');
      expect(normalized.details.fieldErrors.age).toContain('Age cannot be negative');

      const ipcResponse = formatIpcErrorResponse(normalized);
      expect(ipcResponse.success).toBe(false);
      expect(ipcResponse.code).toBe(ErrorCode.VALIDATION_ERROR);
      expect(ipcResponse.details).toBeDefined();
    }
  });

  it('normalizes authentication strings into UNAUTHENTICATED error code', () => {
    const err = new Error('Authentication required. Please log in.');
    const normalized = normalizeError(err, 'AuthTest');
    expect(normalized.code).toBe(ErrorCode.UNAUTHENTICATED);
    expect(normalized.statusCode).toBe(401);
  });

  it('normalizes forbidden strings into FORBIDDEN error code', () => {
    const err = new Error('Forbidden: Insufficient permissions.');
    const normalized = normalizeError(err, 'AuthTest');
    expect(normalized.code).toBe(ErrorCode.FORBIDDEN);
    expect(normalized.statusCode).toBe(403);
  });

  it('normalizes unexpected runtime errors into INTERNAL_ERROR', () => {
    const err = new TypeError('Cannot read property of null');
    const normalized = normalizeError(err, 'CrashTest');
    expect(normalized.code).toBe(ErrorCode.INTERNAL_ERROR);
    expect(normalized.statusCode).toBe(500);
    expect(normalized.isOperational).toBe(false);
  });
});
