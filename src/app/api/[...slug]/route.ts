import { AppError } from '@/lib/domain/errors';
import { handleApiError } from '@/lib/api/response';

async function notFound() {
  return handleApiError(new AppError('NOT_FOUND'));
}

export const GET = notFound;
export const POST = notFound;
export const PATCH = notFound;
export const PUT = notFound;
export const DELETE = notFound;
