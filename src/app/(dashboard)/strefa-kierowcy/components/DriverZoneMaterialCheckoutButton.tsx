'use client';

import { useState, useTransition } from 'react';

import { CreditCard } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface DriverZoneMaterialCheckoutButtonProps {
    postUuid: string;
    hasAccess: boolean;
    className?: string;
    size?: 'default' | 'sm';
    variant?: 'default' | 'outline';
}

export const DriverZoneMaterialCheckoutButton = ({
    postUuid,
    hasAccess,
    className,
    size = 'default',
    variant = 'default',
}: DriverZoneMaterialCheckoutButtonProps) => {
    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState('');

    const startCheckout = () => {
        setError('');
        startTransition(async () => {
            const response = await fetch('/api/payments/checkout-sessions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sourceType: 'driver_zone_material',
                    sourceUuid: postUuid,
                }),
            });
            const data = await response.json().catch(() => null);

            if (!response.ok || !data?.checkoutUrl) {
                setError(data?.message || 'Nie udało się utworzyć płatności.');
                return;
            }

            window.location.assign(data.checkoutUrl);
        });
    };

    if (hasAccess) {
        return null;
    }

    return (
        <div className="space-y-2">
            <Button
                type="button"
                size={size}
                variant={variant}
                className={className}
                disabled={isPending}
                onClick={startCheckout}
            >
                Kup przez Drively
                <CreditCard className="size-4 shrink-0" aria-hidden="true" />
            </Button>
            {error && <p className="text-destructive text-sm font-bold">{error}</p>}
        </div>
    );
};
