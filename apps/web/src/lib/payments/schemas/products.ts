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

export const paymentConsentTypeSchema = z.enum([
    'TERMS_AND_CONDITIONS',
    'DIGITAL_CONTENT_ACCESS',
    'REFUND_POLICY',
    'SUBSCRIPTION_RENEWAL',
]);

export const paymentCheckoutConsentSchema = z.object({
    uuid: z.uuid().optional(),
    consentType: paymentConsentTypeSchema,
    version: z.string().min(1),
    label: z.string().min(1),
    statement: z.string().min(1),
    acceptedAt: z.string().min(1).optional(),
});

// Mirrors `PaymentProductType` on the backend. The two drifted once and the whole
// pricing page went down: the list is parsed as a whole, so one failing product
// took the valid ones with it. A test keeps the lists equal.
export const PAYMENT_PRODUCT_TYPES = [
    'COURSE_ENROLLMENT',
    'THEORY_ACCESS',
    'PREMIUM_ACCESS',
    'SCHOOL_SERVICE',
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
