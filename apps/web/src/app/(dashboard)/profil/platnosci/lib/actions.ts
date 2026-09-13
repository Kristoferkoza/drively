'use server';

import { revalidatePath } from 'next/cache';

import { parseApiErrorMessage } from '@/lib/api-errors';
import {
    getPaymentCheckoutSessions,
    getPaymentEntitlements,
    getPaymentPromotionRedemptions,
    getPaymentSubscriptions,
} from '@/lib/payments/api';
import { paymentSubscriptionSchema } from '@/lib/payments/schemas';
import { paymentRoutes } from '@/lib/routes';
import { api } from '@/server';
import { paymentsApiPaths } from '@/server/api-paths/payments';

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

export const cancelPaymentSubscriptionAction = async (
    subscriptionUuid: string,
) => {
    const response = await api.post(
        paymentsApiPaths.subscriptionCancel.format({ subscriptionUuid }),
        { reason: 'Anulowanie z panelu użytkownika.' },
    );

    if (!response.ok) {
        return {
            success: false,
            message: await parseApiErrorMessage(
                response,
                'Nie udało się anulować subskrypcji.',
            ),
        };
    }

    const raw = await response.json();
    const subscription = paymentSubscriptionSchema.parse(raw);
    revalidatePath(paymentRoutes.account.format());

    return {
        success: true,
        message:
            'Odnowienie zostało anulowane. Dostęp pozostaje aktywny do końca opłaconego okresu bez automatycznego zwrotu.',
        subscription,
    };
};
