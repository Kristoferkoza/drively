import { z } from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';

export const SCHOOL_SERVICE_TYPES = [
    'DRIVING_HOURS',
    'EXAM_CAR_RENTAL',
    'MEDICAL_EXAM',
    'PSYCHOLOGICAL_EXAM',
    'FIRST_AID',
    'E_LEARNING',
    'MATERIALS',
    'VEHICLE_RENTAL',
    'GEAR_RENTAL',
    'STORAGE',
    'ADMIN_FEE',
    'OTHER',
] as const;

export const SCHOOL_SERVICE_FULFILLMENT_TYPES = [
    'MANUAL_FULFILLMENT',
    'DRIVING_HOUR_BALANCE',
    'SCHEDULED_APPOINTMENT',
    'RENTAL_RESERVATION',
    'DOCUMENT_SERVICE',
    'NONE',
] as const;

const booleanFormValueSchema = z.preprocess(
    (value) => value === true || value === 'true' || value === 'on',
    z.boolean(),
);

const nonnegativeIntegerFormValueSchema = z.coerce.number().int().nonnegative();
const quantityFormValueSchema = z.coerce.number().int().min(1).max(100);

export const schoolServiceTypeSchema = z.enum(SCHOOL_SERVICE_TYPES);
export const schoolServiceFulfillmentTypeSchema = z.enum(
    SCHOOL_SERVICE_FULFILLMENT_TYPES,
);

const discountRuleSchema = z.object({
    minQuantity: z.number().int().positive(),
    unitPrice: z.number().int().nonnegative(),
});

const discountRuleFormSchema = z.object({
    minQuantity: quantityFormValueSchema,
    unitPrice: nonnegativeIntegerFormValueSchema,
});

type DiscountRuleFormData = z.output<typeof discountRuleFormSchema>;

export const schoolServiceSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
    description: z.string().optional().default(''),
    serviceType: schoolServiceTypeSchema,
    fulfillmentType: schoolServiceFulfillmentTypeSchema,
    categories: z.array(licenseCategoryCodeSchema).default([]),
    courseAddonPrice: z.number().int().nonnegative(),
    standalonePrice: z.number().int().nonnegative(),
    unitLabel: z.string().default('szt.'),
    minQuantity: z.number().int().positive().default(1),
    maxQuantity: z.number().int().positive().default(1),
    courseAddonDiscountRules: z.array(discountRuleSchema).default([]),
    standaloneDiscountRules: z.array(discountRuleSchema).default([]),
    availableAsCourseAddon: z.boolean(),
    availableStandalone: z.boolean(),
    isActive: z.boolean(),
    sortOrder: z.number().int().nonnegative(),
    createdAt: z.string(),
    updatedAt: z.string(),
});

export const schoolServicesSchema = z.array(schoolServiceSchema);

const refineDiscountRules = (
    rules: DiscountRuleFormData[],
    maxQuantity: number,
    ctx: z.RefinementCtx,
    pathPrefix: 'courseAddonDiscountRules' | 'standaloneDiscountRules',
) => {
    const usedRuleQuantities = new Set<number>();

    rules.forEach((rule, index) => {
        if (rule.minQuantity > maxQuantity) {
            ctx.addIssue({
                code: 'custom',
                path: [pathPrefix, index, 'minQuantity'],
                message: 'Próg nie może przekraczać maksymalnej ilości.',
            });
        }

        if (usedRuleQuantities.has(rule.minQuantity)) {
            ctx.addIssue({
                code: 'custom',
                path: [pathPrefix, index, 'minQuantity'],
                message: 'Progi ilościowe muszą być unikalne.',
            });
        }

        usedRuleQuantities.add(rule.minQuantity);
    });
};

export const schoolServiceFormSchema = z
    .object({
        schoolUuid: z.uuid(),
        serviceUuid: z.uuid().optional(),
        name: z.string().trim().min(2).max(160),
        description: z.string().trim().max(500).default(''),
        serviceType: z.string().pipe(schoolServiceTypeSchema),
        fulfillmentType: z.string().pipe(schoolServiceFulfillmentTypeSchema),
        categories: z.array(licenseCategoryCodeSchema).default([]),
        courseAddonPrice: nonnegativeIntegerFormValueSchema,
        standalonePrice: nonnegativeIntegerFormValueSchema,
        unitLabel: z.string().trim().min(1).max(32).default('szt.'),
        minQuantity: quantityFormValueSchema.default(1),
        maxQuantity: quantityFormValueSchema.default(1),
        courseAddonDiscountRules: z.array(discountRuleFormSchema).default([]),
        standaloneDiscountRules: z.array(discountRuleFormSchema).default([]),
        availableAsCourseAddon: booleanFormValueSchema.default(false),
        availableStandalone: booleanFormValueSchema.default(true),
        isActive: booleanFormValueSchema.default(true),
        sortOrder: nonnegativeIntegerFormValueSchema.default(0),
    })
    .superRefine((service, ctx) => {
        if (service.maxQuantity < service.minQuantity) {
            ctx.addIssue({
                code: 'custom',
                path: ['maxQuantity'],
                message: 'Maksymalna ilość nie może być mniejsza od minimalnej.',
            });
        }

        if (!service.availableAsCourseAddon && !service.availableStandalone) {
            ctx.addIssue({
                code: 'custom',
                path: ['availableStandalone'],
                message: 'Usługa musi być dostępna jako dodatek do kursu albo osobno.',
            });
        }

        refineDiscountRules(
            service.courseAddonDiscountRules,
            service.maxQuantity,
            ctx,
            'courseAddonDiscountRules',
        );
        refineDiscountRules(
            service.standaloneDiscountRules,
            service.maxQuantity,
            ctx,
            'standaloneDiscountRules',
        );
    });

export type SchoolService = z.infer<typeof schoolServiceSchema>;
export type SchoolServiceType = z.infer<typeof schoolServiceTypeSchema>;
export type SchoolServiceFulfillmentType = z.infer<
    typeof schoolServiceFulfillmentTypeSchema
>;
export type SchoolServiceFormInput = z.input<typeof schoolServiceFormSchema>;
export type SchoolServiceFormData = z.output<typeof schoolServiceFormSchema>;
export type SchoolServiceFormDiscountRule = DiscountRuleFormData;
