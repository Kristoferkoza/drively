'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

const DEFAULT_POLL_INTERVAL_MS = 15000;

/** Course chat refresh without websockets: `router.refresh` on an interval while the tab is visible. */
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
