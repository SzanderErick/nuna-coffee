import { z, ZodError, type ZodTypeAny } from 'zod';
import { AppError } from '@/lib/domain/errors';
import { zodFieldErrors } from './response';

export function parseWithSchema<TSchema extends ZodTypeAny>(
  schema: TSchema,
  input: unknown,
): z.output<TSchema> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new AppError('VALIDATION_ERROR', undefined, {
      fieldErrors: zodFieldErrors(result.error),
    });
  }
  return result.data;
}

export async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new AppError('BAD_REQUEST', 'La solicitud no es válida.');
  }
}

export interface MultipartOrderRequest {
  payload: unknown;
  proof: File | null;
}

export async function parseMultipartOrderRequest(request: Request): Promise<MultipartOrderRequest> {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    throw new AppError('BAD_REQUEST', 'La solicitud no es válida.');
  }

  const payloadPart = form.get('payload');
  if (typeof payloadPart !== 'string' || payloadPart.trim().length === 0) {
    throw new AppError('VALIDATION_ERROR', undefined, {
      fieldErrors: { payload: ['Falta el contenido del pedido.'] },
    });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(payloadPart);
  } catch {
    throw new AppError('BAD_REQUEST', 'La solicitud no es válida.');
  }

  const proofPart = form.get('paymentProof');
  const proof = proofPart instanceof File && proofPart.size >= 0 ? proofPart : null;
  return { payload, proof };
}

export function isZodError(error: unknown): error is ZodError {
  return error instanceof ZodError;
}
