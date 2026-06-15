import { z } from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import { COURSE_VARIANT_TYPES } from '@/lib/course-variants';

const booleanFormValueSchema = z.preprocess(
    (value) => value === true || value === 'true' || value === 'on',
    z.boolean(),
);

const nonnegativeIntegerFormValueSchema = z.coerce.number().int().nonnegative();
const quantityFormValueSchema = z.coerce.number().int().min(1).max(100);

const discountRuleSchema = z.object({
    minQuantity: z.number().int().positive(),
    unitPrice: z.number().int().nonnegative(),
});

const discountRuleFormSchema = z.object({
    minQuantity: quantityFormValueSchema,
    unitPrice: nonnegativeIntegerFormValueSchema,
});

export const courseOfferVariantSchema = z.object({
    uuid: z.uuid(),
    variantType: z.enum(COURSE_VARIANT_TYPES),
    name: z.string(),
    description: z.string().optional().default(''),
    price: z.number().int().nonnegative(),
    theoryHours: z.number().int().nonnegative(),
    practiceHours: z.number().int().nonnegative(),
    sortOrder: z.number().int().nonnegative().optional().default(0),
    isDefault: z.boolean(),
    isActive: z.boolean(),
    acceptsEnrollments: z.boolean(),
});

export const courseOfferExtraSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
    description: z.string().optional().default(''),
    price: z.number().int().nonnegative(),
    unitLabel: z.string().default('szt.'),
    minQuantity: z.number().int().positive().default(1),
    maxQuantity: z.number().int().positive().default(1),
    quantityStep: z.number().int().positive().default(1),
    discountRules: z.array(discountRuleSchema).default([]),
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
    variants: z.array(courseOfferVariantSchema).optional().default([]),
    extras: z.array(courseOfferExtraSchema),
    createdAt: z.string(),
    updatedAt: z.string(),
});

export const courseOffersSchema = z.array(courseOfferSchema);

export const courseOfferFormVariantSchema = z.object({
    uuid: z.uuid().optional(),
    variantType: z.string().pipe(z.enum(COURSE_VARIANT_TYPES)),
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().max(255).default(''),
    price: nonnegativeIntegerFormValueSchema,
    theoryHours: nonnegativeIntegerFormValueSchema,
    practiceHours: nonnegativeIntegerFormValueSchema,
    sortOrder: nonnegativeIntegerFormValueSchema.default(0),
    isDefault: booleanFormValueSchema.default(false),
    isActive: booleanFormValueSchema.default(true),
    acceptsEnrollments: booleanFormValueSchema.default(true),
});

export const courseOfferFormExtraSchema = z
    .object({
        uuid: z.uuid().optional(),
        name: z.string().trim().min(2).max(120),
        description: z.string().trim().max(255).default(''),
        price: nonnegativeIntegerFormValueSchema,
        unitLabel: z.string().trim().min(1).max(32).default('szt.'),
        minQuantity: quantityFormValueSchema.default(1),
        maxQuantity: quantityFormValueSchema.default(1),
        quantityStep: quantityFormValueSchema.default(1),
        discountRules: z.array(discountRuleFormSchema).default([]),
        isActive: booleanFormValueSchema.default(true),
    })
    .superRefine((extra, ctx) => {
        if (extra.maxQuantity < extra.minQuantity) {
            ctx.addIssue({
                code: 'custom',
                path: ['maxQuantity'],
                message: 'Maksymalna ilość nie może być mniejsza od minimalnej.',
            });
        }

        if ((extra.maxQuantity - extra.minQuantity) % extra.quantityStep !== 0) {
            ctx.addIssue({
                code: 'custom',
                path: ['quantityStep'],
                message: 'Krok ilości musi pasować do zakresu ilości.',
            });
        }

        const usedRuleQuantities = new Set<number>();
        extra.discountRules.forEach((rule, index) => {
            if (rule.minQuantity > extra.maxQuantity) {
                ctx.addIssue({
                    code: 'custom',
                    path: ['discountRules', index, 'minQuantity'],
                    message: 'Próg nie może przekraczać maksymalnej ilości.',
                });
            }

            if (usedRuleQuantities.has(rule.minQuantity)) {
                ctx.addIssue({
                    code: 'custom',
                    path: ['discountRules', index, 'minQuantity'],
                    message: 'Progi ilościowe muszą być unikalne.',
                });
            }

            usedRuleQuantities.add(rule.minQuantity);
        });
    });

export const courseOfferFormSchema = z
    .object({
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
        variants: z.array(courseOfferFormVariantSchema).default([]),
        extras: z.array(courseOfferFormExtraSchema).default([]),
    })
    .superRefine((data, ctx) => {
        const defaultVariantsCount = data.variants.filter(
            (variant) => variant.isDefault,
        ).length;

        if (defaultVariantsCount <= 1) return;

        ctx.addIssue({
            code: 'custom',
            path: ['variants'],
            message: 'Tylko jeden wariant kursu może być domyślny.',
        });
    });

export type CourseOfferVariant = z.infer<typeof courseOfferVariantSchema>;
export type CourseOffer = z.infer<typeof courseOfferSchema>;
export type CourseOfferFormVariant = z.output<typeof courseOfferFormVariantSchema>;
export type CourseOfferFormExtra = z.output<typeof courseOfferFormExtraSchema>;
export type CourseOfferFormInput = z.input<typeof courseOfferFormSchema>;
export type CourseOfferFormData = z.output<typeof courseOfferFormSchema>;
