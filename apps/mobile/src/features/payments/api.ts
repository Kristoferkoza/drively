import { z } from 'zod';

import { apiFetch, fetchValidated } from '@/lib/api/client';

// Compact projection of PaymentCheckoutSessionSerializer, which carries 45+
// fields - commission policies, provider fee snapshots, seller accounts. None
// of that is the learner's business; it is the platform's accounting. What is
// left is what a receipt says: what, when, how much, did it work.
const billingDocumentSchema = z.object({
    uuid: z.string(),
    number: z.string(),
    documentType: z.string(),
    downloadUrl: z.string().default(''),
    issueDate: z.string(),
});

const complaintSchema = z.object({
    uuid: z.string(),
    status: z.string(),
    subject: z.string(),
    resolutionNote: z.string().default(''),
});

const paymentSchema = z.object({
    uuid: z.string(),
    productName: z.string(),
    sourceLabel: z.string().default(''),
    status: z.string(),
    // Minor units (grosze), like everywhere else in the payment module.
    amount: z.number().int(),
    currency: z.string(),
    refundedAmount: z.number().int().default(0),
    failureReason: z.string().default(''),
    createdAt: z.string(),
    completedAt: z.string().nullable(),
    billingDocuments: z.array(billingDocumentSchema).default([]),
    complaints: z.array(complaintSchema).default([]),
    // Relative web path of the provider page (`/platnosci/<uuid>`); the list
    // sends it too, and the handoff screen turns it into an absolute address.
    checkoutUrl: z.string().default(''),
});

// Both list endpoints answer with a bare array, not a paginated envelope -
// the web schemas say the same. Expecting {results} would fail validation on
// every response.
const paymentListSchema = z.array(paymentSchema);

export type Payment = z.infer<typeof paymentSchema>;
export type PaymentBillingDocument = z.infer<typeof billingDocumentSchema>;
export type PaymentComplaint = z.infer<typeof complaintSchema>;

export function fetchPayments(): Promise<Payment[]> {
    return fetchValidated(
        paymentListSchema,
        '/api/v1/payments/checkout-sessions/',
    );
}

const subscriptionSchema = z.object({
    uuid: z.string(),
    productName: z.string(),
    status: z.string(),
    amount: z.number().int(),
    currency: z.string(),
    billingPeriod: z.string(),
    currentPeriodEnd: z.string(),
    cancelAtPeriodEnd: z.boolean(),
});

const subscriptionListSchema = z.array(subscriptionSchema);

export type PaymentSubscription = z.infer<typeof subscriptionSchema>;

export function fetchSubscriptions(): Promise<PaymentSubscription[]> {
    return fetchValidated(
        subscriptionListSchema,
        '/api/v1/payments/subscriptions/',
    );
}

export function cancelSubscription(uuid: string): Promise<unknown> {
    return apiFetch(`/api/v1/payments/subscriptions/${uuid}/cancel/`, {
        method: 'POST',
        body: {},
    });
}

export type ComplaintType =
    'REFUND_REQUEST' | 'ACCESS_PROBLEM' | 'INVOICE_REQUEST' | 'OTHER';

export function createComplaint(
    sessionUuid: string,
    body: { complaintType: ComplaintType; subject: string; message: string },
): Promise<unknown> {
    return apiFetch(
        `/api/v1/payments/checkout-sessions/${sessionUuid}/complaints/`,
        { method: 'POST', body },
    );
}

/**
 * One payment, re-read from the server.
 *
 * This is the only thing that may decide whether a checkout worked: the return
 * from the provider proves nothing, only the webhook does. The handoff screen
 * calls this after coming back, and keeps calling it while the answer is still
 * "pending".
 */
export function fetchPayment(uuid: string): Promise<Payment> {
    return fetchValidated(
        paymentSchema,
        `/api/v1/payments/checkout-sessions/${uuid}/`,
    );
}
