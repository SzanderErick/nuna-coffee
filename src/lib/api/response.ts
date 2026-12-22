import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { AppError, ERROR_STATUS, toErrorBody, type ErrorCode } from '@/lib/domain/errors';
import { logEvent } from './log';

export function jsonOk<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, { status });
}

export function errorResponse(error: AppError): NextResponse {
  return NextResponse.json(toErrorBody(error), { status: error.status });
}

export function zodFieldErrors(error: ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join('.') : 'root';
    const list = fieldErrors[key] ?? [];
    list.push(issue.message);
    fieldErrors[key] = list;
  }
  return fieldErrors;
}

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof AppError) {
    return errorResponse(error);
  }
  if (error instanceof ZodError) {
    return errorResponse(
      new AppError('VALIDATION_ERROR', undefined, { fieldErrors: zodFieldErrors(error) }),
    );
  }
  const requestId = crypto.randomUUID();
  logEvent('error', 'api_unhandled_error', {
    requestId,
    message: error instanceof Error ? error.message : 'unknown',
  });
  const body = toErrorBody(new AppError('INTERNAL_ERROR'));
  return NextResponse.json(body, { status: ERROR_STATUS.INTERNAL_ERROR });
}

export function apiError(
  code: ErrorCode,
  message?: string,
  options?: { fieldErrors?: Record<string, string[]>; details?: Record<string, unknown> },
): AppError {
  return new AppError(code, message, options);
}
