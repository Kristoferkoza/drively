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
            Czekamy na potwierdzenie płatności. Ten widok odświeża się
            automatycznie co kilka sekund.
        </p>
    );
};
