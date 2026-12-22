import { z } from 'zod';
import { isValidFullName, normalizeFullName } from '@/lib/domain/normalizers';
import { PICKUP_TIME_PENDING } from '@/lib/domain/whatsapp';

export function resolvePickupTimeForOrder(
  fulfillmentType: 'PICKUP' | 'DELIVERY',
): string | null {
  return fulfillmentType === 'PICKUP' ? PICKUP_TIME_PENDING : null;
}

const customerFullNameSchema = z
  .string()
  .transform((value) => normalizeFullName(value))
  .refine((value) => isValidFullName(value), {
    message: 'Por favor ingresa tu nombre y apellido.',
  });

export const orderCreateItemSchema = z
  .object({
    productId: z.string().uuid(),
    quantity: z.number().int().min(1).max(20),
    optionIds: z
      .array(z.string().uuid())
      .max(30)
      .refine((ids) => new Set(ids).size === ids.length, {
        message: 'Las opciones no pueden repetirse.',
      }),
    notes: z.string().max(200).nullable().optional(),
    expectedUnitPriceCents: z.number().int().min(0).optional(),
  })
  .strict();

export const orderCreatePayloadSchema = z
  .object({
    items: z.array(orderCreateItemSchema).min(1).max(20),
    customerName: customerFullNameSchema,
    customerPhone: z
      .string()
      .min(7)
      .max(18)
      .regex(/^[0-9+\s-]+$/, 'Ingresa un número boliviano válido.'),
    fulfillmentType: z.enum(['PICKUP', 'DELIVERY']),
    pickupTime: z.string().trim().min(1).max(40).nullable().optional(),
    deliveryReference: z.string().trim().min(1).max(200).nullable().optional(),
    notes: z.string().max(300).nullable().optional(),
    paymentMethod: z.enum(['CASH_ON_PICKUP', 'QR']),
    expectedTotalCents: z.number().int().min(0).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.fulfillmentType === 'PICKUP') {
      if (value.deliveryReference) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['deliveryReference'],
          message: 'El recojo en tienda no lleva referencia de delivery.',
        });
      }
    } else {
      if (!value.deliveryReference) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['deliveryReference'],
          message: 'Indica la referencia de delivery.',
        });
      }
      if (value.pickupTime) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['pickupTime'],
          message: 'El delivery no lleva hora de recojo.',
        });
      }
    }
  });

export type OrderCreatePayload = z.infer<typeof orderCreatePayloadSchema>;
export type OrderCreateItem = z.infer<typeof orderCreateItemSchema>;
