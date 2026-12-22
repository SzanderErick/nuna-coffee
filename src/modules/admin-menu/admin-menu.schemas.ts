import { z } from 'zod';

const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Usa minúsculas, números y guiones (ej. cafe-del-dia).');

const selectionTypeSchema = z.enum(['SINGLE', 'MULTI']);

export const optionCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(60),
    priceDeltaCents: z.number().int().min(0).max(100000).default(0),
    isDefault: z.boolean().default(false),
    isAvailable: z.boolean().default(true),
    displayOrder: z.number().int().min(0).default(0),
  })
  .strict();

export const optionUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(60).optional(),
    priceDeltaCents: z.number().int().min(0).max(100000).optional(),
    isDefault: z.boolean().optional(),
    isAvailable: z.boolean().optional(),
    isActive: z.boolean().optional(),
    displayOrder: z.number().int().min(0).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, { message: 'Nada que actualizar.' });

export const optionGroupCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(60),
    selectionType: selectionTypeSchema,
    isRequired: z.boolean().default(false),
    minSelections: z.number().int().min(0).max(10).optional(),
    maxSelections: z.number().int().min(1).max(10).optional(),
    displayOrder: z.number().int().min(0).default(0),
    isActive: z.boolean().default(true),
    options: z.array(optionCreateSchema).max(50).optional(),
  })
  .strict();

export const optionGroupUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(60).optional(),
    selectionType: selectionTypeSchema.optional(),
    isRequired: z.boolean().optional(),
    minSelections: z.number().int().min(0).max(10).optional(),
    maxSelections: z.number().int().min(1).max(10).optional(),
    displayOrder: z.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, { message: 'Nada que actualizar.' });

export const categoryCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(60),
    slug: z
      .string()
      .trim()
      .min(1)
      .max(60)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Usa minúsculas, números y guiones.'),
    displayOrder: z.number().int().min(0).default(0),
    isActive: z.boolean().default(true),
  })
  .strict();

export const categoryUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(60).optional(),
    slug: z
      .string()
      .trim()
      .min(1)
      .max(60)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Usa minúsculas, números y guiones.')
      .optional(),
    displayOrder: z.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, { message: 'Nada que actualizar.' });

export const productCreateSchema = z
  .object({
    categoryId: z.string().uuid(),
    name: z.string().trim().min(1).max(80),
    slug: slugSchema,
    description: z.string().max(300).nullable().optional(),
    basePriceCents: z.number().int().min(100).max(1000000),
    imageUrl: z.string().max(500).nullable().optional(),
    displayOrder: z.number().int().min(0).default(0),
    isAvailable: z.boolean().default(true),
    isActive: z.boolean().default(true),
    optionGroups: z.array(optionGroupCreateSchema).max(20).optional(),
  })
  .strict();

export const productUpdateSchema = z
  .object({
    categoryId: z.string().uuid().optional(),
    name: z.string().trim().min(1).max(80).optional(),
    slug: slugSchema.optional(),
    description: z.string().max(300).nullable().optional(),
    basePriceCents: z.number().int().min(100).max(1000000).optional(),
    imageUrl: z.string().max(500).nullable().optional(),
    displayOrder: z.number().int().min(0).optional(),
    isAvailable: z.boolean().optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, { message: 'Nada que actualizar.' });

export const availabilityUpdateSchema = z
  .object({
    isAvailable: z.boolean(),
  })
  .strict();

export type CategoryCreateInput = z.infer<typeof categoryCreateSchema>;
export type CategoryUpdateInput = z.infer<typeof categoryUpdateSchema>;
export type ProductCreateInput = z.infer<typeof productCreateSchema>;
export type ProductUpdateInput = z.infer<typeof productUpdateSchema>;
export type OptionCreateInput = z.infer<typeof optionCreateSchema>;
export type OptionUpdateInput = z.infer<typeof optionUpdateSchema>;
export type OptionGroupCreateInput = z.infer<typeof optionGroupCreateSchema>;
export type OptionGroupUpdateInput = z.infer<typeof optionGroupUpdateSchema>;
