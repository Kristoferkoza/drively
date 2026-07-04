'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

const DEFAULT_POLL_INTERVAL_MS = 15000;

/**
 * Odswieza dane serwerowe strony (`router.refresh`) w regularnych odstepach,
 * dopoki karta jest widoczna - podstawa "pollingowego" odswiezania czatu
 * kursu bez websocketow.
 */
export const useChatPolling = (
    intervalMs: number = DEFAULT_POLL_INTERVAL_MS,
): void => {
    const router = useRouter();

    useEffect(() => {
        const interval = setInterval(() => {
            if (document.visibilityState === 'visible') {
                router.refresh();
            }
        }, intervalMs);

        return () => clearInterval(interval);
    }, [router, intervalMs]);
};
