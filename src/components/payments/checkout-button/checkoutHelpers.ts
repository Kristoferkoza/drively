import type { PaymentCheckoutSourceType } from '@/components/payments/checkout-button/types';

const SUBSCRIPTION_CHECKOUT_CONSENTS = [
    'TERMS_AND_CONDITIONS',
    'REFUND_POLICY',
    'DIGITAL_CONTENT_ACCESS',
    'SUBSCRIPTION_RENEWAL',
] as const;

const MATERIAL_CHECKOUT_CONSENTS = [
    'TERMS_AND_CONDITIONS',
    'REFUND_POLICY',
    'DIGITAL_CONTENT_ACCESS',
] as const;

interface CheckoutPayloadInput {
    priceCode?: string;
    sourceType?: PaymentCheckoutSourceType;
    sourceUuid?: string;
}

export const getCheckoutPayload = ({
    priceCode,
    sourceType,
    sourceUuid,
}: CheckoutPayloadInput) => {
    if (priceCode) return { priceCode };

    return {
        sourceType,
        sourceUuid,
    };
};

export const getCheckoutConsents = (sourceType?: PaymentCheckoutSourceType) => {
    if (sourceType === 'driver_zone_material')
        return MATERIAL_CHECKOUT_CONSENTS;

    return SUBSCRIPTION_CHECKOUT_CONSENTS;
};

export const getConsentDescription = (
    sourceType?: PaymentCheckoutSourceType,
) => {
    if (sourceType === 'driver_zone_material') {
        return [
            'Akceptuję regulamin, zasady płatności i rozpoczęcie',
            'świadczenia dostępu cyfrowego. Wiem, że po rozpoczęciu',
            'dostępu do materiału zwrot nie jest standardowym procesem.',
        ].join(' ');
    }

    return [
        'Akceptuję regulamin, zasady płatności i rozpoczęcie',
        'świadczenia dostępu cyfrowego. Wiem, że anulowanie',
        'subskrypcji zatrzymuje kolejne odnowienia, ale nie',
        'skraca bieżącego opłaconego okresu.',
    ].join(' ');
};

export const createCheckoutIdempotencyKey = () => {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
        return `checkout-${crypto.randomUUID()}`;
    }

    return `checkout-${Date.now()}-${Math.random().toString(36).slice(2)}`;
};
