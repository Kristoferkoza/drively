'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

const REFRESH_INTERVAL_MS = 5000;

type PaymentStatusAutoRefreshProps = {
    enabled: boolean;
};

export const PaymentStatusAutoRefresh = ({
    enabled,
}: PaymentStatusAutoRefreshProps) => {
    const router = useRouter();

    useEffect(() => {
        if (!enabled) return;

        const intervalId = window.setInterval(() => {
            router.refresh();
        }, REFRESH_INTERVAL_MS);

        return () => window.clearInterval(intervalId);
    }, [enabled, router]);

    if (!enabled) return null;

    return (
        <p className="text-muted-foreground text-sm">
            Status odświeża się co kilka sekund.
        </p>
    );
};
