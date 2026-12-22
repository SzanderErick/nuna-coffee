import { z } from 'zod';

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
    customerName: z.string().trim().min(2).max(60),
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
      if (!value.pickupTime) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['pickupTime'],
          message: 'Indica la hora de recojo.',
        });
      }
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
