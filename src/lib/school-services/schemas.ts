import { z } from 'zod';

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

export const schoolServiceTypeSchema = z.enum(SCHOOL_SERVICE_TYPES);
export const schoolServiceFulfillmentTypeSchema = z.enum(
    SCHOOL_SERVICE_FULFILLMENT_TYPES,
);

export const schoolServiceDiscountRuleSchema = z.object({
    minQuantity: z.number().int().positive(),
    unitPrice: z.number().int().nonnegative(),
});

export type SchoolServiceType = z.infer<typeof schoolServiceTypeSchema>;
export type SchoolServiceFulfillmentType = z.infer<
    typeof schoolServiceFulfillmentTypeSchema
>;
export type SchoolServiceDiscountRule = z.infer<
    typeof schoolServiceDiscountRuleSchema
>;
