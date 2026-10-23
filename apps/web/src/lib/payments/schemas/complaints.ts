import { z } from 'zod';

import { paymentRefundSchema } from './refunds';

export const paymentComplaintTypeSchema = z.enum([
    'REFUND_REQUEST',
    'ACCESS_PROBLEM',
    'INVOICE_REQUEST',
    'OTHER',
]);

export const paymentComplaintStatusSchema = z.enum([
    'NEW',
    'IN_REVIEW',
    'RESOLVED',
    'REJECTED',
    'CANCELLED',
]);

// Support moves a complaint to any status but the one it was filed in.
export const paymentComplaintSupportStatusSchema =
    paymentComplaintStatusSchema.exclude(['NEW']);

export const paymentComplaintSchema = z.object({
    uuid: z.uuid(),
    checkoutSessionUuid: z.uuid(),
    complaintType: paymentComplaintTypeSchema,
    status: paymentComplaintStatusSchema,
    subject: z.string().min(1),
    message: z.string().min(1),
    contactEmail: z.string(),
    requestedAmount: z.number().int().nonnegative().nullable(),
    currency: z.string().min(1),
    // Internal support PII and the support actions: only returned by staff/admin
    // endpoints, omitted on user-facing complaint responses. Optional so both payloads validate.
    handledByEmail: z.string().nullable().optional(),
    canBeDecided: z.boolean().optional(),
    canBeReopened: z.boolean().optional(),
    // Whole days an open complaint has waited, counted by the backend in local time; null once closed.
    waitingDays: z.number().int().nonnegative().nullable().optional(),
    handledAt: z.string().nullable(),
    resolvedAt: z.string().nullable(),
    resolutionNote: z.string(),
    refund: paymentRefundSchema.nullable(),
    refundableAmount: z.number().int().nonnegative(),
    canBeCancelledByUser: z.boolean(),
    createdAt: z.string().min(1),
    updatedAt: z.string().min(1),
});

export const paymentComplaintAdminListSchema = z.array(paymentComplaintSchema);

export type PaymentComplaint = z.infer<typeof paymentComplaintSchema>;
