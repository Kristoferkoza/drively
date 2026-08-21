import { z } from 'zod';

export const paymentRefundSchema = z.object({
    uuid: z.uuid(),
    checkoutSessionUuid: z.uuid(),
    orderUuid: z.uuid().nullable(),
    transactionUuid: z.uuid().nullable(),
    provider: z.string().min(1),
    providerReference: z.string().min(1),
    status: z.enum(['PENDING', 'SUCCEEDED', 'FAILED', 'CANCELLED']),
    refundType: z.enum([
        'WITHDRAWAL',
        'SCHOOL_CANCELLATION',
        'LATE_CANCELLATION',
    ]),
    amount: z.number().int().nonnegative(),
    platformFeeAmount: z.number().int().nonnegative(),
    providerFeeAmount: z.number().int().nonnegative(),
    sellerAmount: z.number().int().nonnegative(),
    currency: z.string().min(1),
    reason: z.string(),
    processedAt: z.string().nullable(),
    createdAt: z.string().min(1),
});

export type PaymentRefund = z.infer<typeof paymentRefundSchema>;
