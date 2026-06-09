'use server';

import { revalidatePath } from 'next/cache';

import { parseApiErrorMessage } from '@/lib/api-errors';
import {
    getPaymentCheckoutSessions,
    getPaymentEntitlements,
    getPaymentSubscriptions,
} from '@/lib/payments/api';
import { paymentSubscriptionSchema } from '@/lib/payments/schemas';
import { api } from '@/server';
import { paymentsApiPaths } from '@/server/api-paths/payments';

export const getProfilePaymentsAction = async () => {
    const [sessions, entitlements, subscriptions] = await Promise.all([
        getPaymentCheckoutSessions(),
        getPaymentEntitlements(),
        getPaymentSubscriptions(),
    ]);

    return { sessions, entitlements, subscriptions };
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
    revalidatePath('/profil/platnosci');

    return {
        success: true,
        message:
            'Subskrypcja została oznaczona do anulowania po zakończeniu okresu.',
        subscription,
    };
};
