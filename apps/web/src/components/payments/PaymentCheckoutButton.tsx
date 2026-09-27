'use client';

import { useId, useState, type ReactNode } from 'react';

import { CreditCard } from 'lucide-react';

import { PaymentPromotionCodePreviewCard } from '@/components/payments/PaymentPromotionCodePreviewCard';
import { PaymentCheckoutConsent } from '@/components/payments/checkout-button/PaymentCheckoutConsent';
import { PaymentPromotionCodeField } from '@/components/payments/checkout-button/PaymentPromotionCodeField';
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
import { usePromotionCodePreview } from '@/components/payments/checkout-button/use-promotion-code-preview';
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
    const consentId = useId();
    const [hasAcceptedConsents, setHasAcceptedConsents] = useState(false);
    const [promotionCode, setPromotionCode] = useState('');
    const checkoutPayload = getCheckoutPayload({
        priceCode,
        sourceType,
        sourceUuid,
        quantity,
        schoolServiceItems,
    });
    const checkoutContextKey = JSON.stringify(checkoutPayload);
    const { isCheckoutPending, startCheckout } =
        useCheckoutSession(errorMessage);
    const {
        promotionPreview,
        promotionError,
        isPreviewPending,
        clearPromotionPreview,
        previewPromotionCode,
    } = usePromotionCodePreview(checkoutContextKey);
    const [errorState, setErrorState] = useState(() => ({
        key: checkoutContextKey,
        message: '',
    }));
    const error =
        (errorState.key === checkoutContextKey ? errorState.message : '') ||
        promotionError;
    const setError = (message: string) => {
        setErrorState({ key: checkoutContextKey, message });
    };
    const isCheckoutDisabled =
        disabled || isCheckoutPending || !hasAcceptedConsents;
    const isPromotionPreviewDisabled =
        disabled || isPreviewPending || !promotionCode.trim();
    const consentSegments = getConsentSegments(sourceType);
    const promotionInputId = `${consentId}-promotion`;

    const handleCheckout = () => {
        if (!hasAcceptedConsents) {
            setError(
                'Zaakceptuj wymagane zgody przed przejściem do płatności.',
            );
            return;
        }

        setError('');
        startCheckout(
            {
                ...checkoutPayload,
                promotionCode: promotionCode.trim() || undefined,
                acceptedConsents: getCheckoutConsents(sourceType),
            },
            setError,
        );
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
                    clearPromotionPreview();
                    setError('');
                }}
                onPreview={() => {
                    setError('');
                    previewPromotionCode(checkoutPayload, promotionCode);
                }}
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
