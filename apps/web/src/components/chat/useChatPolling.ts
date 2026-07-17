'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

const DEFAULT_POLL_INTERVAL_MS = 15000;

/**
 * Refreshes the page's server data (`router.refresh`) at regular intervals,
 * as long as the tab is visible - the basis of the "polling" refresh of the
 * course chat without websockets.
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
