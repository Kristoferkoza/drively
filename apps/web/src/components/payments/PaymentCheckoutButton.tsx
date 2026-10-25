'use client';

import { useState, type ReactNode } from 'react';

import { CreditCard } from 'lucide-react';

import {
    PaymentCheckoutTerms,
    useCheckoutTerms,
} from '@/components/payments/checkout-button/PaymentCheckoutTerms';
import {
    getCheckoutConsents,
    getConsentSegments,
} from '@/components/payments/checkout-button/checkout-helpers';
import type { PaymentSchoolServiceCheckoutItem } from '@/components/payments/checkout-button/types';
import { useCheckoutSession } from '@/components/payments/checkout-button/use-checkout-session';
import { Button } from '@/components/ui/button';

interface PaymentCheckoutButtonProps {
    children: ReactNode;
    schoolServiceItems: PaymentSchoolServiceCheckoutItem[];
    className?: string;
    disabled?: boolean;
    errorMessage?: string;
}

export const PaymentCheckoutButton = ({
    children,
    schoolServiceItems,
    className,
    disabled = false,
    errorMessage = 'Nie udało się rozpocząć płatności. Nic nie zostało pobrane. Spróbuj ponownie za chwilę.',
}: PaymentCheckoutButtonProps) => {
    const checkoutPayload = {
        sourceType: 'school_service',
        schoolServiceItems,
    } as const;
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
    const consentSegments = getConsentSegments('school_service');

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
                acceptedConsents: getCheckoutConsents('school_service'),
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
