import 'server-only';

import { query, queryRequired } from '@/server';
import { paymentsApiPaths } from '@/server/api-paths/payments';

import {
    paymentAccessSummarySchema,
    paymentCheckoutSessionSchema,
    paymentProductListSchema,
    type PaymentAccessSummary,
    type PaymentCheckoutSession,
    type PaymentProduct,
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

export const getPaymentAccessSummary = async (): Promise<PaymentAccessSummary> => {
    return query(paymentsApiPaths.access.format(), paymentAccessSummarySchema, {
        fallback: EMPTY_ACCESS,
        fallbackStatuses: [401, 403, 404],
    });
};

export const getPaymentCheckoutSession = async (
    sessionUuid: string,
): Promise<PaymentCheckoutSession> => {
    return queryRequired(
        paymentsApiPaths.checkoutSession.format({ sessionUuid }),
        paymentCheckoutSessionSchema,
    );
};
