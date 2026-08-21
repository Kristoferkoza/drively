import { z } from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';

const SCHOOL_SERVICE_TYPES = [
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

const SCHOOL_SERVICE_FULFILLMENT_TYPES = [
    'MANUAL_FULFILLMENT',
    'DRIVING_HOUR_BALANCE',
    'SCHEDULED_APPOINTMENT',
    'RENTAL_RESERVATION',
    'DOCUMENT_SERVICE',
    'NONE',
] as const;

export const schoolServiceTypeSchema = z.enum(SCHOOL_SERVICE_TYPES);
export const schoolServiceFulfillmentTypeSchema = z.enum(
    SCHOOL_SERVICE_FULFILLMENT_TYPES,
);

export const schoolServiceDiscountRuleSchema = z.object({
    minQuantity: z.number().int().positive(),
    unitPrice: z.number().int().nonnegative(),
});

/**
 * A school's service offering as read from the public catalog, minus
 * `availableAsCourseAddon`/`availableStandalone`: the two callers require
 * those differently (one leaves them required, the other defaults them), so
 * each extends this base with its own version instead of the shape being
 * silently loosened or tightened for the other.
 */
export const publicSchoolServiceFieldsSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
    description: z.string().optional().default(''),
    serviceType: schoolServiceTypeSchema,
    fulfillmentType: schoolServiceFulfillmentTypeSchema,
    categories: z.array(licenseCategoryCodeSchema).default([]),
    price: z.number().int().nonnegative(),
    unitLabel: z.string().default('szt.'),
    minQuantity: z.number().int().positive().default(1),
    maxQuantity: z.number().int().positive().default(1),
    discountRules: z.array(schoolServiceDiscountRuleSchema).default([]),
    studentPrice: z
        .number()
        .int()
        .nonnegative()
        .nullable()
        .optional()
        .default(null),
    studentDiscountRules: z
        .array(schoolServiceDiscountRuleSchema)
        .optional()
        .default([]),
    usesStudentPricing: z.boolean().optional().default(false),
});

export type SchoolServiceType = z.infer<typeof schoolServiceTypeSchema>;
export type SchoolServiceFulfillmentType = z.infer<
    typeof schoolServiceFulfillmentTypeSchema
>;
