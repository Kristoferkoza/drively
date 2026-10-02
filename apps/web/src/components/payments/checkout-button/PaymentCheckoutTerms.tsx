'use client';

import { useId, useState } from 'react';

import { PaymentPromotionCodePreviewCard } from '@/components/payments/PaymentPromotionCodePreviewCard';

import { PaymentCheckoutConsent } from './PaymentCheckoutConsent';
import { PaymentPromotionCodeField } from './PaymentPromotionCodeField';
import type { ConsentSegment } from './checkout-helpers';
import { usePromotionCodePreview } from './use-promotion-code-preview';

// What a checkout's terms hold: the consent, the code, and the code's preview for `promotionScope`.
export const useCheckoutTerms = (promotionScope: string) => {
    const idPrefix = useId();
    const [accepted, setAccepted] = useState(false);
    const [promotionCode, setPromotionCode] = useState('');
    const promotion = usePromotionCodePreview(promotionScope);
    return {
        idPrefix,
        accepted,
        setAccepted,
        promotionCode,
        setPromotionCode,
        ...promotion,
    };
};

interface PaymentCheckoutTermsProps {
    terms: ReturnType<typeof useCheckoutTerms>;
    segments: ConsentSegment[];
    isCheckoutPending: boolean;
    isPreviewDisabled: boolean;
    onPreview: () => void;
    // Changing the consent or the code makes the last error stale.
    onEdit: () => void;
}

// The consent, the promotion code and its preview, in the order every checkout shows them.
export const PaymentCheckoutTerms = ({
    terms,
    segments,
    isCheckoutPending,
    isPreviewDisabled,
    onPreview,
    onEdit,
}: PaymentCheckoutTermsProps) => (
    <>
        <PaymentCheckoutConsent
            id={terms.idPrefix}
            checked={terms.accepted}
            segments={segments}
            onCheckedChange={(checked) => {
                terms.setAccepted(checked);
                onEdit();
            }}
        />
        <PaymentPromotionCodeField
            inputId={`${terms.idPrefix}-promotion`}
            value={terms.promotionCode}
            disabled={isCheckoutPending}
            isPreviewPending={terms.isPreviewPending}
            isPreviewDisabled={isPreviewDisabled}
            onChange={(value) => {
                terms.setPromotionCode(value);
                terms.clearPromotionPreview();
                onEdit();
            }}
            onPreview={onPreview}
        />
        {terms.promotionPreview && (
            <PaymentPromotionCodePreviewCard preview={terms.promotionPreview} />
        )}
    </>
);
