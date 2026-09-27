import { useRef, useTransition } from 'react';

import { postToApiRoute } from '@/lib/api-route-request';
import { webApiRoutes } from '@/lib/routes';

import { createCheckoutIdempotencyKey } from './checkout-helpers';

// One key per order: a second click on the same order reuses it, so the backend
// answers with the session it already opened, and any change gets a new one.
export const useCheckoutSession = (fallbackMessage: string) => {
    const [isCheckoutPending, startTransition] = useTransition();
    const keyRef = useRef<{ order: string; value: string } | null>(null);

    const startCheckout = (
        order: Record<string, unknown>,
        onError: (message: string) => void,
    ) => {
        const orderKey = JSON.stringify(order);
        if (keyRef.current?.order !== orderKey) {
            keyRef.current = {
                order: orderKey,
                value: createCheckoutIdempotencyKey(),
            };
        }
        const idempotencyKey = keyRef.current.value;

        startTransition(async () => {
            const result = await postToApiRoute<{ checkoutUrl?: string }>(
                webApiRoutes.checkoutSessions.format(),
                { ...order, idempotencyKey },
                fallbackMessage,
            );

            if (!result.ok || !result.data?.checkoutUrl) {
                keyRef.current = null;
                onError(result.ok ? fallbackMessage : result.message);
                return;
            }

            window.location.assign(result.data.checkoutUrl);
        });
    };

    return { isCheckoutPending, startCheckout };
};
