'use client';

import { useId, useRef, useState, useTransition, type ReactNode } from 'react';

import { CreditCard } from 'lucide-react';

import { PaymentPromotionCodePreviewCard } from '@/components/payments/PaymentPromotionCodePreviewCard';
import { PaymentCheckoutConsent } from '@/components/payments/checkout-button/PaymentCheckoutConsent';
import { PaymentPromotionCodeField } from '@/components/payments/checkout-button/PaymentPromotionCodeField';
import {
    createCheckoutIdempotencyKey,
    getCheckoutConsents,
    getCheckoutPayload,
    getConsentSegments,
} from '@/components/payments/checkout-button/checkout-helpers';
import type {
    PaymentCheckoutSourceType,
    PaymentSchoolServiceCheckoutItem,
} from '@/components/payments/checkout-button/types';
import { Button } from '@/components/ui/button';

import type { PaymentPromotionCodePreview } from '@/lib/payments/schemas';
import { webApiRoutes } from '@/lib/routes';

interface PaymentCheckoutButtonProps {
    children: ReactNode;
    priceCode?: string;
    sourceType?: PaymentCheckoutSourceType;
    sourceUuid?: string;
    quantity?: number;
    schoolServiceItems?: PaymentSchoolServiceCheckoutItem[];
    className?: string;
    size?: 'default' | 'sm' | 'xs';
    variant?: 'default' | 'outline' | 'secondary';
    disabled?: boolean;
    errorMessage?: string;
}

export const PaymentCheckoutButton = ({
    children,
    priceCode,
    sourceType,
    sourceUuid,
    quantity,
    schoolServiceItems,
    className,
    size = 'default',
    variant = 'default',
    disabled = false,
    errorMessage = 'Nie udało się utworzyć płatności.',
}: PaymentCheckoutButtonProps) => {
    const consentId = useId();
    const [isCheckoutPending, startCheckoutTransition] = useTransition();
    const [isPreviewPending, startPreviewTransition] = useTransition();
    const [hasAcceptedConsents, setHasAcceptedConsents] = useState(false);
    const [promotionCode, setPromotionCode] = useState('');
    const checkoutContextKey = JSON.stringify({
        priceCode,
        sourceType,
        sourceUuid,
        quantity,
        schoolServiceItems: schoolServiceItems ?? [],
    });
    const [promotionPreviewState, setPromotionPreviewState] = useState<{
        key: string;
        preview: PaymentPromotionCodePreview | null;
    }>(() => ({ key: checkoutContextKey, preview: null }));
    const [errorState, setErrorState] = useState(() => ({
        key: checkoutContextKey,
        message: '',
    }));
    const idempotencyKeyRef = useRef<{
        key: string;
        value: string | null;
    }>({ key: checkoutContextKey, value: null });
    const promotionPreview =
        promotionPreviewState.key === checkoutContextKey
            ? promotionPreviewState.preview
            : null;
    const error =
        errorState.key === checkoutContextKey ? errorState.message : '';
    const setPromotionPreview = (
        preview: PaymentPromotionCodePreview | null,
    ) => {
        setPromotionPreviewState({ key: checkoutContextKey, preview });
    };
    const setError = (message: string) => {
        setErrorState({ key: checkoutContextKey, message });
    };
    const isCheckoutDisabled =
        disabled || isCheckoutPending || !hasAcceptedConsents;
    const isPromotionPreviewDisabled =
        disabled || isPreviewPending || !promotionCode.trim();
    const consentSegments = getConsentSegments(sourceType);
    const promotionInputId = `${consentId}-promotion`;

    const startCheckout = () => {
        if (!hasAcceptedConsents) {
            setError(
                'Zaakceptuj wymagane zgody przed przejściem do płatności.',
            );
            return;
        }

        setError('');
        const currentIdempotencyKey =
            idempotencyKeyRef.current.key === checkoutContextKey
                ? idempotencyKeyRef.current.value
                : null;
        const idempotencyKey =
            currentIdempotencyKey ?? createCheckoutIdempotencyKey();
        idempotencyKeyRef.current = {
            key: checkoutContextKey,
            value: idempotencyKey,
        };

        startCheckoutTransition(async () => {
            const checkoutPayload = getCheckoutPayload({
                priceCode,
                sourceType,
                sourceUuid,
                quantity,
                schoolServiceItems,
            });
            const response = await fetch(
                webApiRoutes.checkoutSessions.format(),
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        ...checkoutPayload,
                        idempotencyKey,
                        promotionCode: promotionCode.trim() || undefined,
                        acceptedConsents: getCheckoutConsents(sourceType),
                    }),
                },
            );

            const data = await response.json().catch(() => null);
            if (!response.ok || !data?.checkoutUrl) {
                idempotencyKeyRef.current = {
                    key: checkoutContextKey,
                    value: null,
                };
                setError(data?.message || errorMessage);
                return;
            }

            window.location.assign(data.checkoutUrl);
        });
    };

    const previewPromotionCode = () => {
        const code = promotionCode.trim();
        if (!code) return;

        setError('');
        setPromotionPreview(null);
        startPreviewTransition(async () => {
            const checkoutPayload = getCheckoutPayload({
                priceCode,
                sourceType,
                sourceUuid,
                quantity,
                schoolServiceItems,
            });
            const response = await fetch(
                webApiRoutes.previewPromotionCode.format(),
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        ...checkoutPayload,
                        code,
                    }),
                },
            );

            const data = await response.json().catch(() => null);
            if (!response.ok) {
                setError(
                    data?.message ||
                        'Nie udało się sprawdzić kodu promocyjnego.',
                );
                return;
            }

            setPromotionPreview(data as PaymentPromotionCodePreview);
        });
    };

    return (
        <div className="space-y-2">
            <PaymentCheckoutConsent
                id={consentId}
                checked={hasAcceptedConsents}
                segments={consentSegments}
                onCheckedChange={(checked) => {
                    setHasAcceptedConsents(checked);
                    setError('');
                }}
            />
            <PaymentPromotionCodeField
                inputId={promotionInputId}
                value={promotionCode}
                disabled={isCheckoutPending}
                isPreviewPending={isPreviewPending}
                isPreviewDisabled={isPromotionPreviewDisabled}
                onChange={(value) => {
                    setPromotionCode(value);
                    setPromotionPreview(null);
                    setError('');
                }}
                onPreview={previewPromotionCode}
            />
            {promotionPreview && (
                <PaymentPromotionCodePreviewCard preview={promotionPreview} />
            )}
            <Button
                type="button"
                size={size}
                variant={variant}
                icon={CreditCard}
                iconPosition="end"
                className={className}
                disabled={isCheckoutDisabled}
                onClick={startCheckout}
            >
                {children}
            </Button>
            {error && (
                <p className="text-danger-text text-sm font-bold">{error}</p>
            )}
        </div>
    );
};
