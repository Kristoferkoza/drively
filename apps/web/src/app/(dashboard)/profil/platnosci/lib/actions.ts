'use server';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import {
    getPaymentCheckoutSessions,
    getPaymentEntitlements,
    getPaymentPromotionRedemptions,
    getPaymentSubscriptions,
} from '@/lib/payments/api';
import {
    paymentSubscriptionSchema,
    type PaymentSubscription,
} from '@/lib/payments/schemas';
import { paymentRoutes } from '@/lib/routes';
import { api } from '@/server';
import { paymentsApiPaths } from '@/server/api-paths/payments';
import type { FormState } from '@/types/form-state';

export const getProfilePaymentsAction = async () => {
    const [sessions, entitlements, subscriptions, promotionRedemptions] =
        await Promise.all([
            getPaymentCheckoutSessions(),
            getPaymentEntitlements(),
            getPaymentSubscriptions(),
            getPaymentPromotionRedemptions(),
        ]);

    return { sessions, entitlements, subscriptions, promotionRedemptions };
};

// The message is required on both branches, because the button renders one
// or the other and has nothing to fall back on.
interface CancelSubscriptionState extends FormState {
    message: string;
    subscription?: PaymentSubscription;
}

export const cancelPaymentSubscriptionAction = async (
    subscriptionUuid: string,
): Promise<CancelSubscriptionState> =>
    runMutationAction<Response, CancelSubscriptionState>({
        logLabel: 'cancelPaymentSubscriptionAction',
        mutate: () =>
            api.post(
                paymentsApiPaths.subscriptionCancel.format({
                    subscriptionUuid,
                }),
                { reason: 'Anulowanie z panelu użytkownika.' },
            ),
        isSuccess: responseSucceeded,
        failure: async (response) => ({
            success: false,
            message: await parseApiErrorMessage(
                response,
                'Nie udało się anulować subskrypcji. Spróbuj ponownie za chwilę.',
            ),
        }),
        revalidate: () => [paymentRoutes.account.format()],
        success: async (response) => ({
            success: true,
            message:
                'Odnowienie zostało anulowane. Dostęp pozostaje aktywny do końca opłaconego okresu bez automatycznego zwrotu.',
            subscription: paymentSubscriptionSchema.parse(
                await response.json(),
            ),
        }),
    });
