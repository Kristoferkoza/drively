import { z } from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';

const booleanFormValueSchema = z.preprocess(
    (value) => value === true || value === 'true' || value === 'on',
    z.boolean(),
);

const nonnegativeIntegerFormValueSchema = z.coerce.number().int().nonnegative();

export const courseOfferExtraSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
    description: z.string().optional().default(''),
    price: z.number().int().nonnegative(),
    isActive: z.boolean(),
});

export const courseOfferSchema = z.object({
    uuid: z.uuid(),
    name: z.string().optional().default(''),
    category: licenseCategoryCodeSchema,
    categoryName: z.string().optional().default(''),
    basePrice: z.number().int().nonnegative(),
    theoryHours: z.number().int().nonnegative(),
    practiceHours: z.number().int().nonnegative(),
    installmentsAvailable: z.boolean(),
    isActive: z.boolean(),
    acceptsEnrollments: z.boolean(),
    extras: z.array(courseOfferExtraSchema),
    createdAt: z.string(),
    updatedAt: z.string(),
});

export const courseOffersSchema = z.array(courseOfferSchema);

export const courseOfferFormExtraSchema = z.object({
    uuid: z.uuid().optional(),
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().max(255).default(''),
    price: nonnegativeIntegerFormValueSchema,
    isActive: booleanFormValueSchema.default(true),
});

export const courseOfferFormSchema = z.object({
    schoolUuid: z.uuid(),
    offerUuid: z.uuid().optional(),
    category: licenseCategoryCodeSchema,
    name: z.string().trim().max(255).default(''),
    basePrice: nonnegativeIntegerFormValueSchema,
    theoryHours: nonnegativeIntegerFormValueSchema,
    practiceHours: nonnegativeIntegerFormValueSchema,
    installmentsAvailable: booleanFormValueSchema,
    isActive: booleanFormValueSchema,
    acceptsEnrollments: booleanFormValueSchema,
    extras: z.array(courseOfferFormExtraSchema).default([]),
});

export type CourseOffer = z.infer<typeof courseOfferSchema>;
export type CourseOfferFormExtra = z.output<typeof courseOfferFormExtraSchema>;
export type CourseOfferFormInput = z.input<typeof courseOfferFormSchema>;
export type CourseOfferFormData = z.output<typeof courseOfferFormSchema>;
