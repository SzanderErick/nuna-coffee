import { z } from 'zod';
import { isValidTime, parseTimeToMinutes } from '@/lib/domain/hours';

const timeSchema = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Usa una hora válida en formato HH:MM (24 horas).');

export const businessIntervalSchema = z
  .object({
    open: timeSchema,
    close: timeSchema,
  })
  .strict()
  .superRefine((value, ctx) => {
    if (!isValidTime(value.open) || !isValidTime(value.close)) return;
    const open = parseTimeToMinutes(value.open);
    const close = parseTimeToMinutes(value.close);
    if (open !== null && close !== null && close <= open) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['close'],
        message: 'La hora de cierre debe ser mayor que la hora de apertura.',
      });
    }
  });

export const dayBusinessHoursSchema = z
  .object({
    day: z.number().int().min(1).max(7),
    closed: z.boolean(),
    intervals: z.array(businessIntervalSchema).max(2, 'Máximo 2 turnos por día.'),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.closed || value.intervals.length === 0) {
      if (!value.closed) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['intervals'],
          message: 'Agrega al menos un turno de apertura y cierre o marca el día como cerrado.',
        });
      }
      return;
    }
    const intervals = value.intervals
      .map((interval) => ({
        open: parseTimeToMinutes(interval.open),
        close: parseTimeToMinutes(interval.close),
      }))
      .filter(
        (interval): interval is { open: number; close: number } =>
          interval.open !== null && interval.close !== null,
      )
      .sort((a, b) => a.open - b.open);
    for (let index = 1; index < intervals.length; index += 1) {
      const previous = intervals[index - 1];
      const current = intervals[index];
      if (previous && current && current.open < previous.close) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['intervals'],
          message: 'Los turnos de un mismo día no pueden superponerse.',
        });
        break;
      }
    }
  });

export const weeklyBusinessHoursSchema = z
  .array(dayBusinessHoursSchema)
  .length(7, 'El horario debe incluir los 7 días de la semana.')
  .superRefine((days, ctx) => {
    const unique = new Set(days.map((day) => day.day));
    if (unique.size !== 7) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [],
        message: 'El horario debe incluir cada día de la semana (lunes a domingo) una sola vez.',
      });
    }
  });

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
    storeStatus: z.enum(['AUTO', 'OPEN', 'CLOSED']).optional(),
    businessHours: weeklyBusinessHoursSchema.optional(),
    testModeForceOpen: z.boolean().optional(),
    deliveryEnabled: z.boolean().optional(),
    creatorName: z.string().trim().min(1).max(80).optional(),
    creatorBio: z.string().trim().min(1).max(600).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, { message: 'Nada que actualizar.' });

export type StoreSettingsUpdateInput = z.infer<typeof storeSettingsUpdateSchema>;
