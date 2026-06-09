'use client';

import { useRef, useState, useTransition, type ReactNode } from 'react';

import { CreditCard } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface PaymentCheckoutButtonProps {
    children: ReactNode;
    priceCode?: string;
    sourceType?: 'driver_zone_material';
    sourceUuid?: string;
    className?: string;
    size?: 'default' | 'sm' | 'xs';
    variant?: 'default' | 'outline' | 'secondary';
    disabled?: boolean;
    errorMessage?: string;
}

const getCheckoutPayload = ({
    priceCode,
    sourceType,
    sourceUuid,
}: Pick<
    PaymentCheckoutButtonProps,
    'priceCode' | 'sourceType' | 'sourceUuid'
>) => {
    if (priceCode) return { priceCode };

    return {
        sourceType,
        sourceUuid,
    };
};

const createCheckoutIdempotencyKey = () => {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
        return `checkout-${crypto.randomUUID()}`;
    }

    return `checkout-${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

export const PaymentCheckoutButton = ({
    children,
    priceCode,
    sourceType,
    sourceUuid,
    className,
    size = 'default',
    variant = 'default',
    disabled = false,
    errorMessage = 'Nie udało się utworzyć płatności.',
}: PaymentCheckoutButtonProps) => {
    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState('');
    const idempotencyKeyRef = useRef<string | null>(null);

    const startCheckout = () => {
        setError('');
        const idempotencyKey =
            idempotencyKeyRef.current ?? createCheckoutIdempotencyKey();
        idempotencyKeyRef.current = idempotencyKey;

        startTransition(async () => {
            const checkoutPayload = getCheckoutPayload({
                priceCode,
                sourceType,
                sourceUuid,
            });
            const response = await fetch('/api/payments/checkout-sessions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...checkoutPayload,
                    idempotencyKey,
                }),
            });

            const data = await response.json().catch(() => null);
            if (!response.ok || !data?.checkoutUrl) {
                idempotencyKeyRef.current = null;
                setError(data?.message || errorMessage);
                return;
            }

            window.location.assign(data.checkoutUrl);
        });
    };

    return (
        <div className="space-y-2">
            <Button
                type="button"
                size={size}
                variant={variant}
                className={className}
                disabled={disabled || isPending}
                onClick={startCheckout}
            >
                {children}
                <CreditCard className="size-4 shrink-0" aria-hidden="true" />
            </Button>
            {error && (
                <p className="text-destructive text-sm font-bold">{error}</p>
            )}
        </div>
    );
};
