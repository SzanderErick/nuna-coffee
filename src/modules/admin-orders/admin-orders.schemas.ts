import { z } from 'zod';

const orderStatusEnum = z.enum(['RECEIVED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELLED']);

export const adminOrderListQuerySchema = z.object({
  view: z.enum(['active', 'history']).default('active'),
  status: orderStatusEnum.optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida (YYYY-MM-DD).')
    .optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

export type AdminOrderListQuery = z.infer<typeof adminOrderListQuerySchema>;

export const orderStatusUpdateSchema = z
  .object({
    toStatus: z.enum(['PREPARING', 'READY', 'COMPLETED', 'CANCELLED']),
    reason: z.string().max(200).nullable().optional(),
  })
  .strict();

export const orderPaymentUpdateSchema = z
  .object({
    paymentStatus: z.enum(['PAID', 'UNPAID']),
  })
  .strict();

export const orderPickupTimeUpdateSchema = z
  .object({
    pickupTime: z
      .string()
      .trim()
      .min(1, 'Ingresa una hora estimada de recojo (1 a 40 caracteres).')
      .max(40, 'Ingresa una hora estimada de recojo (1 a 40 caracteres).'),
  })
  .strict();
