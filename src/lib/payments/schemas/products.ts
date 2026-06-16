import { z } from 'zod';

export const paymentPriceSchema = z.object({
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

export const paymentProductSchema = z.object({
    uuid: z.uuid(),
    code: z.string().min(1),
    name: z.string().min(1),
    description: z.string(),
    productType: z.enum([
        'COURSE_ENROLLMENT',
        'THEORY_ACCESS',
        'PREMIUM_ACCESS',
        'DRIVER_ZONE_MATERIAL',
        'SCHOOL_SERVICE',
    ]),
    accessMode: z.enum(['ONE_TIME', 'LIFETIME', 'SUBSCRIPTION']),
    requiredConsents: z.array(paymentCheckoutConsentSchema),
    prices: z.array(paymentPriceSchema),
});

export const paymentProductListSchema = z.array(paymentProductSchema);

export type PaymentPrice = z.infer<typeof paymentPriceSchema>;
export type PaymentCheckoutConsent = z.infer<
    typeof paymentCheckoutConsentSchema
>;
export type PaymentProduct = z.infer<typeof paymentProductSchema>;
