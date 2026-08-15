import { z } from 'zod';

import { paymentBillingDocumentSchema } from './billingDocuments';
import { paymentComplaintSchema } from './complaints';
import {
    paymentCommissionPolicySnapshotSchema,
    paymentProviderFeePolicySnapshotSchema,
} from './policies';
import { paymentCheckoutConsentSchema } from './products';
import {
    paymentPromotionCodeSnapshotSchema,
    paymentPromotionRedemptionSchema,
} from './promotionCodes';
import { paymentRefundSchema } from './refunds';

/**
 * One line of a school-service order as the client asks for it.
 *
 * Two payment routes declared this identically. It is a request contract, so
 * it lives with the rest of them rather than twice at the edge.
 */
export const schoolServiceItemRequestSchema = z.object({
    serviceUuid: z.uuid(),
    quantity: z.number().int().min(1).max(100),
});

const paymentOrderLineSchema = z.object({
    uuid: z.uuid(),
    lineKey: z.string().min(1),
    productCode: z.string().min(1),
    productName: z.string().min(1),
    priceCode: z.string().nullable(),
    label: z.string().min(1),
    quantity: z.number().int().positive(),
    unitAmount: z.number().int().nonnegative(),
    totalAmount: z.number().int().nonnegative(),
    currency: z.string().min(1),
    sourceType: z.string(),
    sourceId: z.string(),
});

export const paymentCheckoutSessionSchema = z.object({
    uuid: z.uuid(),
    productCode: z.string().min(1),
    productName: z.string().min(1),
    productType: z.string().min(1),
    priceCode: z.string().nullable(),
    priceLabel: z.string().nullable(),
    provider: z.string().min(1),
    providerReference: z.string().min(1),
    idempotencyKey: z.string(),
    status: z.enum([
        'PENDING',
        'REQUIRES_ACTION',
        'SUCCEEDED',
        'FAILED',
        'CANCELLED',
        'EXPIRED',
    ]),
    amount: z.number().int().nonnegative(),
    currency: z.string().min(1),
    platformFeeAmount: z.number().int().nonnegative(),
    providerFeeAmount: z.number().int().nonnegative(),
    sellerAmount: z.number().int().nonnegative(),
    platformCommissionRate: z.number().nonnegative(),
    commissionPolicyCode: z.string().nullable(),
    commissionPolicySnapshot: paymentCommissionPolicySnapshotSchema,
    providerFeePolicyCode: z.string().nullable(),
    providerFeePolicySnapshot: paymentProviderFeePolicySnapshotSchema,
    promotionCode: z.string().nullable(),
    promotionCodeSnapshot: paymentPromotionCodeSnapshotSchema,
    promotionDiscountAmount: z.number().int().nonnegative(),
    originalAmount: z.number().int().nonnegative(),
    promotionRedemptions: z.array(paymentPromotionRedemptionSchema),
    sourceType: z.string(),
    sourceId: z.string(),
    sourceLabel: z.string(),
    accessGranted: z.boolean(),
    failureReason: z.string(),
    orderUuid: z.uuid().nullable(),
    orderStatus: z
        .enum([
            'DRAFT',
            'PENDING_PAYMENT',
            'PAID',
            'FAILED',
            'CANCELLED',
            'EXPIRED',
            'REFUNDED',
            'PARTIALLY_REFUNDED',
        ])
        .nullable(),
    orderLines: z.array(paymentOrderLineSchema),
    refundedAmount: z.number().int().nonnegative(),
    refunds: z.array(paymentRefundSchema),
    acceptedConsents: z.array(paymentCheckoutConsentSchema),
    billingDocuments: z.array(paymentBillingDocumentSchema),
    complaints: z.array(paymentComplaintSchema),
    latestTransactionStatus: z
        .enum([
            'CREATED',
            'REQUIRES_ACTION',
            'SUCCEEDED',
            'FAILED',
            'CANCELLED',
            'EXPIRED',
            'REFUNDED',
        ])
        .nullable(),
    checkoutUrl: z.string().min(1),
    expiresAt: z.string().nullable(),
    completedAt: z.string().nullable(),
    createdAt: z.string().min(1),
});

export const paymentCheckoutSessionListSchema = z.array(
    paymentCheckoutSessionSchema,
);

export type PaymentCheckoutSession = z.infer<
    typeof paymentCheckoutSessionSchema
>;
