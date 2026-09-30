import { z } from 'zod';

import { dateTimeSchema } from '@/lib/schemas/transforms';

const paymentEntitlementSchema = z.object({
    uuid: z.uuid(),
    code: z.string().min(1),
    label: z.string().min(1),
    status: z.enum(['ACTIVE', 'EXPIRED', 'REVOKED']),
    startsAt: z.string().min(1),
    expiresAt: z.string().nullable(),
    productCode: z.string().nullable(),
    checkoutSessionUuid: z.uuid().nullable(),
    grantSource: z.enum([
        'CHECKOUT',
        'MANUAL',
        'PROMOTION',
        'SUPPORT',
        'SCHOOL',
    ]),
    grantReason: z.string(),
    grantReference: z.string(),
    grantedByEmail: z.string().nullable(),
    // The backend's enforcement rule; `status` stays ACTIVE past the end of a grant.
    isActive: z.boolean(),
});

export const paymentSubscriptionSchema = z.object({
    uuid: z.uuid(),
    productCode: z.string().min(1),
    productName: z.string().min(1),
    productType: z.string().min(1),
    priceCode: z.string().min(1),
    priceLabel: z.string().min(1),
    checkoutSessionUuid: z.uuid(),
    status: z.enum(['ACTIVE', 'CANCELLED', 'EXPIRED', 'PAST_DUE']),
    currentPeriodStart: z.string().min(1),
    currentPeriodEnd: z.string().min(1),
    cancelAtPeriodEnd: z.boolean(),
    cancelledAt: z.string().nullable(),
    cancellationReason: z.string(),
    cancellationEffectiveAt: z.string().nullable(),
    cancellationPolicy: z.string().min(1),
    refundCreated: z.boolean(),
    amount: z.number().int().nonnegative(),
    currency: z.string().min(1),
    billingPeriod: z.string().min(1),
});

export const paymentAccessSummarySchema = z.object({
    theory: z.object({
        hasTheoryAccess: z.boolean(),
        hasPremiumAccess: z.boolean(),
        freeExamAttemptsPerDay: z.number().int().nonnegative(),
        freeExamAttemptsRemainingToday: z.number().int().nonnegative(),
        canCreateExamSession: z.boolean(),
        canUseAcceleratedExam: z.boolean(),
        // Null means either no access or access without an end, so it is read
        // together with the two booleans above, never on its own.
        theoryAccessExpiresAt: dateTimeSchema.nullable(),
        premiumAccessExpiresAt: dateTimeSchema.nullable(),
    }),
});

export const paymentEntitlementListSchema = z.array(paymentEntitlementSchema);
export const paymentSubscriptionListSchema = z.array(paymentSubscriptionSchema);

export type PaymentEntitlement = z.infer<typeof paymentEntitlementSchema>;
export type PaymentSubscription = z.infer<typeof paymentSubscriptionSchema>;
export type PaymentAccessSummary = z.infer<typeof paymentAccessSummarySchema>;
