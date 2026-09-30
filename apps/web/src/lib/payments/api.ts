import 'server-only';

import { FREE_EXAM_ATTEMPTS_PER_DAY } from '@/lib/theory-exam-facts';
import { query } from '@/server';
import { paymentsApiPaths } from '@/server/api-paths/payments';

import {
    paymentAccessSummarySchema,
    paymentCheckoutSessionListSchema,
    paymentCheckoutSessionSchema,
    paymentComplaintAdminListSchema,
    paymentEntitlementListSchema,
    paymentOperationsSummarySchema,
    paymentProductListSchema,
    paymentPromotionRedemptionListSchema,
    paymentSubscriptionListSchema,
    type PaymentAccessSummary,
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
        freeExamAttemptsPerDay: FREE_EXAM_ATTEMPTS_PER_DAY,
        freeExamAttemptsRemainingToday: 0,
        canCreateExamSession: false,
        canUseAcceleratedExam: false,
        theoryAccessExpiresAt: null,
        premiumAccessExpiresAt: null,
    },
};

export const getPaymentProducts = async (): Promise<PaymentProduct[]> => {
    return query(paymentsApiPaths.products.format(), paymentProductListSchema, {
        fallback: [],
        fallbackStatuses: [403, 404],
    });
};

export const getPaymentAccessSummary =
    async (): Promise<PaymentAccessSummary> => {
        return query(
            paymentsApiPaths.access.format(),
            paymentAccessSummarySchema,
            {
                fallback: EMPTY_ACCESS,
                fallbackStatuses: [403, 404],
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
            fallbackStatuses: [403, 404],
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
            fallbackStatuses: [403, 404],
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
            fallbackStatuses: [403, 404],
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
            fallbackStatuses: [403, 404],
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
            nullableStatuses: [403, 404],
        },
    );
};

export const getPaymentOperationsSummary =
    async (): Promise<PaymentOperationsSummary | null> => {
        return query(
            paymentsApiPaths.paymentOperationsSummary.format(),
            paymentOperationsSummarySchema,
            {
                nullableStatuses: [403, 404],
            },
        );
    };

export const getPaymentCheckoutSession = async (
    sessionUuid: string,
): Promise<PaymentCheckoutSession | null> => {
    // 403/404 mean "no such session for this user" -> notFound() at the page.
    // A 5xx or network failure is NOT that: it must reach the route error
    // boundary, not be flattened into a false "nie znaleziono".
    return query(
        paymentsApiPaths.checkoutSession.format({ sessionUuid }),
        paymentCheckoutSessionSchema,
        { nullableStatuses: [403, 404] },
    );
};
