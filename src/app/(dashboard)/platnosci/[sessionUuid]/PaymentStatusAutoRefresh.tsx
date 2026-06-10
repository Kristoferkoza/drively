'use client';

import { useEffect } from 'react';

import { useRouter } from 'next/navigation';

const REFRESH_INTERVAL_MS = 5000;

type PaymentStatusAutoRefreshProps = {
    enabled: boolean;
};

export function PaymentStatusAutoRefresh({
    enabled,
}: PaymentStatusAutoRefreshProps) {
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
            Status oczekuje na zdarzenie operatora. Odświeżamy ten widok
            automatycznie co kilka sekund.
        </p>
    );
}
