import { z } from 'zod';

export const storeSettingsUpdateSchema = z
  .object({
    storeName: z.string().trim().min(1).max(60).optional(),
    whatsappNumber: z
      .string()
      .trim()
      .min(7)
      .max(18)
      .regex(/^[0-9+\s-]+$/, 'Ingresa un número boliviano válido.')
      .optional(),
    acceptingOrders: z.boolean().optional(),
    deliveryEnabled: z.boolean().optional(),
    creatorName: z.string().trim().min(1).max(80).optional(),
    creatorBio: z.string().trim().min(1).max(600).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, { message: 'Nada que actualizar.' });

export type StoreSettingsUpdateInput = z.infer<typeof storeSettingsUpdateSchema>;
