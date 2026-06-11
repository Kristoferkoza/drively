import 'server-only';

import { query, queryRequired } from '@/server';
import { paymentsApiPaths } from '@/server/api-paths/payments';

import {
    paymentAccessSummarySchema,
    paymentBillingDocumentListSchema,
    paymentCheckoutSessionListSchema,
    paymentCheckoutSessionSchema,
    paymentComplaintAdminListSchema,
    paymentEntitlementListSchema,
    paymentOperationsSummarySchema,
    paymentProductListSchema,
    paymentPromotionRedemptionListSchema,
    paymentSubscriptionListSchema,
    type PaymentAccessSummary,
    type PaymentBillingDocument,
    type PaymentCheckoutSession,
    type PaymentComplaint,
    type PaymentEntitlement,
    type PaymentOperationsSummary,
    type PaymentProduct,
    type PaymentPromotionRedemption,
    type PaymentSubscription,
} from './schemas';

const EMPTY_ACCESS: PaymentAccessSummary = {
    theory: {
        hasTheoryAccess: false,
        hasPremiumAccess: false,
        freeExamAttemptsPerDay: 1,
        freeExamAttemptsRemainingToday: 0,
        canCreateExamSession: false,
    },
};

export const getPaymentProducts = async (): Promise<PaymentProduct[]> => {
    return query(paymentsApiPaths.products.format(), paymentProductListSchema, {
        fallback: [],
        fallbackStatuses: [401, 403, 404],
    });
};

export const getPaymentAccessSummary =
    async (): Promise<PaymentAccessSummary> => {
        return query(
            paymentsApiPaths.access.format(),
            paymentAccessSummarySchema,
            {
                fallback: EMPTY_ACCESS,
                fallbackStatuses: [401, 403, 404],
            },
        );
    };

export const getPaymentCheckoutSessions = async (): Promise<
    PaymentCheckoutSession[]
> => {
    return query(
        paymentsApiPaths.checkoutSessions.format(),
        paymentCheckoutSessionListSchema,
        {
            fallback: [],
            fallbackStatuses: [401, 403, 404],
        },
    );
};

export const getPaymentBillingDocuments = async (): Promise<
    PaymentBillingDocument[]
> => {
    return query(
        paymentsApiPaths.billingDocuments.format(),
        paymentBillingDocumentListSchema,
        {
            fallback: [],
            fallbackStatuses: [401, 403, 404],
        },
    );
};

export const getPaymentEntitlements = async (): Promise<
    PaymentEntitlement[]
> => {
    return query(
        paymentsApiPaths.entitlements.format(),
        paymentEntitlementListSchema,
        {
            fallback: [],
            fallbackStatuses: [401, 403, 404],
        },
    );
};

export const getPaymentSubscriptions = async (): Promise<
    PaymentSubscription[]
> => {
    return query(
        paymentsApiPaths.subscriptions.format(),
        paymentSubscriptionListSchema,
        {
            fallback: [],
            fallbackStatuses: [401, 403, 404],
        },
    );
};

export const getPaymentPromotionRedemptions = async (): Promise<
    PaymentPromotionRedemption[]
> => {
    return query(
        paymentsApiPaths.promotionRedemptions.format(),
        paymentPromotionRedemptionListSchema,
        {
            fallback: [],
            fallbackStatuses: [401, 403, 404],
        },
    );
};

export const getPaymentAdminComplaints = async (params?: {
    status?: string;
}): Promise<PaymentComplaint[] | null> => {
    return query(
        paymentsApiPaths.paymentComplaintAdminList.format(),
        paymentComplaintAdminListSchema,
        {
            params,
            nullableStatuses: [401, 403, 404],
        },
    );
};

export const getPaymentOperationsSummary =
    async (): Promise<PaymentOperationsSummary | null> => {
        return query(
            paymentsApiPaths.paymentOperationsSummary.format(),
            paymentOperationsSummarySchema,
            {
                nullableStatuses: [401, 403, 404],
            },
        );
    };

export const getPaymentCheckoutSession = async (
    sessionUuid: string,
): Promise<PaymentCheckoutSession> => {
    return queryRequired(
        paymentsApiPaths.checkoutSession.format({ sessionUuid }),
        paymentCheckoutSessionSchema,
    );
};
