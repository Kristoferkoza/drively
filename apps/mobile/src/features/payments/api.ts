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
    // Mirrors `CheckoutSession.source_type`. A `course_enrollment` payment
    // copies `SchoolCourseOffer.base_price` straight across - already whole
    // zloty, not the minor units this field's own comment used to claim for
    // the whole module (QA-MOBILE-024). `formatPaymentAmount` in
    // `./presentation` is the only place that should branch on this field.
    sourceType: z.string().default(''),
    status: z.string(),
    // Confirmed whole zloty for `course_enrollment` (see `sourceType`
    // above). Every other source still goes through the historical
    // minor-units (grosze) reading below; QA-MOBILE-024 did not re-verify
    // that for the rest of the module, and there is early evidence (the
    // demo payment catalog's whole-zloty seed prices, and web rendering this
    // same field without dividing) that it may be wrong there too. Chasing
    // that is out of this fix's scope; see the PR description.
    amount: z.number().int(),
    currency: z.string(),
    // The order's own state, separate from the session's. A refund never
    // moves `status`: CheckoutSessionStatus has no REFUNDED value at all, so
    // this is the only field that can say the money came back.
    orderStatus: z.string().default(''),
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
