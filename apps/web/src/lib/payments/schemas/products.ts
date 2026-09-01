import { z } from 'zod';

const paymentPriceSchema = z.object({
    uuid: z.uuid(),
    code: z.string().min(1),
    label: z.string().min(1),
    amount: z.number().int().nonnegative(),
    currency: z.string().min(1),
    billingPeriod: z.string().min(1),
    durationDays: z.number().int().positive().nullable(),
    platformCommissionRate: z.number().nonnegative(),
});

export const paymentCheckoutConsentSchema = z.object({
    uuid: z.uuid().optional(),
    consentType: z.enum([
        'TERMS_AND_CONDITIONS',
        'DIGITAL_CONTENT_ACCESS',
        'REFUND_POLICY',
        'SUBSCRIPTION_RENEWAL',
    ]),
    version: z.string().min(1),
    label: z.string().min(1),
    statement: z.string().min(1),
    acceptedAt: z.string().min(1).optional(),
});

/**
 * Every product type the catalogue can answer with, mirroring
 * `PaymentProductType` in `apps/backend/apps/payments/choices.py`.
 *
 * The two lists drifted once and the whole pricing page went down with it:
 * one seeded `DRIVER_ZONE_MATERIAL` product failed validation, and because the
 * list is parsed as a whole, the four products that did validate went with it.
 * A test keeps the lists equal, because nothing here reads the field and a
 * missing value therefore buys an outage and nothing else.
 */
export const PAYMENT_PRODUCT_TYPES = [
    'COURSE_ENROLLMENT',
    'THEORY_ACCESS',
    'PREMIUM_ACCESS',
    'SCHOOL_SERVICE',
    'DRIVER_ZONE_MATERIAL',
] as const;

const paymentProductSchema = z.object({
    uuid: z.uuid(),
    code: z.string().min(1),
    name: z.string().min(1),
    description: z.string(),
    productType: z.enum(PAYMENT_PRODUCT_TYPES),
    accessMode: z.enum(['ONE_TIME', 'LIFETIME', 'SUBSCRIPTION']),
    requiredConsents: z.array(paymentCheckoutConsentSchema),
    prices: z.array(paymentPriceSchema),
});

export const paymentProductListSchema = z.array(paymentProductSchema);

export type PaymentPrice = z.infer<typeof paymentPriceSchema>;
export type PaymentProduct = z.infer<typeof paymentProductSchema>;
