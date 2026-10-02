'use client';

import { useState, type ReactNode } from 'react';

import { CreditCard } from 'lucide-react';

import {
    PaymentCheckoutTerms,
    useCheckoutTerms,
} from '@/components/payments/checkout-button/PaymentCheckoutTerms';
import {
    getCheckoutConsents,
    getCheckoutPayload,
    getConsentSegments,
} from '@/components/payments/checkout-button/checkout-helpers';
import type {
    PaymentCheckoutSourceType,
    PaymentSchoolServiceCheckoutItem,
} from '@/components/payments/checkout-button/types';
import { useCheckoutSession } from '@/components/payments/checkout-button/use-checkout-session';
import { Button } from '@/components/ui/button';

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
    const checkoutPayload = getCheckoutPayload({
        priceCode,
        sourceType,
        sourceUuid,
        quantity,
        schoolServiceItems,
    });
    const checkoutContextKey = JSON.stringify(checkoutPayload);
    const terms = useCheckoutTerms(checkoutContextKey);
    const { isCheckoutPending, startCheckout } =
        useCheckoutSession(errorMessage);
    const [errorState, setErrorState] = useState(() => ({
        key: checkoutContextKey,
        message: '',
    }));
    const error =
        (errorState.key === checkoutContextKey ? errorState.message : '') ||
        terms.promotionError;
    const setError = (message: string) => {
        setErrorState({ key: checkoutContextKey, message });
    };
    const isCheckoutDisabled = disabled || isCheckoutPending || !terms.accepted;
    const isPromotionPreviewDisabled =
        disabled || terms.isPreviewPending || !terms.promotionCode.trim();
    const consentSegments = getConsentSegments(sourceType);

    const handleCheckout = () => {
        if (!terms.accepted) {
            setError(
                'Zaakceptuj wymagane zgody przed przejściem do płatności.',
            );
            return;
        }

        setError('');
        startCheckout(
            {
                ...checkoutPayload,
                promotionCode: terms.promotionCode.trim() || undefined,
                acceptedConsents: getCheckoutConsents(sourceType),
            },
            setError,
        );
    };

    return (
        <div className="space-y-2">
            <PaymentCheckoutTerms
                terms={terms}
                segments={consentSegments}
                isCheckoutPending={isCheckoutPending}
                isPreviewDisabled={isPromotionPreviewDisabled}
                onPreview={() => {
                    setError('');
                    terms.previewPromotionCode(
                        checkoutPayload,
                        terms.promotionCode,
                    );
                }}
                onEdit={() => setError('')}
            />
            <Button
                type="button"
                size={size}
                variant={variant}
                icon={CreditCard}
                iconPosition="end"
                className={className}
                disabled={isCheckoutDisabled}
                onClick={handleCheckout}
            >
                {children}
            </Button>
            {error && (
                <p className="text-danger-text text-sm font-bold">{error}</p>
            )}
        </div>
    );
};
