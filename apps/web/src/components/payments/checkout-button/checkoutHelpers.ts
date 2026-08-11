import type {
    PaymentCheckoutSourceType,
    PaymentSchoolServiceCheckoutItem,
} from '@/components/payments/checkout-button/types';

import { legalRoutes } from '@/lib/routes';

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

const SCHOOL_SERVICE_CHECKOUT_CONSENTS = [
    'TERMS_AND_CONDITIONS',
    'REFUND_POLICY',
] as const;

interface CheckoutPayloadInput {
    priceCode?: string;
    sourceType?: PaymentCheckoutSourceType;
    sourceUuid?: string;
    quantity?: number;
    schoolServiceItems?: PaymentSchoolServiceCheckoutItem[];
}

export const getCheckoutPayload = ({
    priceCode,
    sourceType,
    sourceUuid,
    quantity,
    schoolServiceItems,
}: CheckoutPayloadInput) => {
    if (priceCode) return { priceCode };

    return {
        sourceType,
        sourceUuid,
        ...(quantity ? { quantity } : {}),
        ...(schoolServiceItems?.length ? { schoolServiceItems } : {}),
    };
};

export const getCheckoutConsents = (sourceType?: PaymentCheckoutSourceType) => {
    if (sourceType === 'driver_zone_material')
        return MATERIAL_CHECKOUT_CONSENTS;

    if (sourceType === 'school_service')
        return SCHOOL_SERVICE_CHECKOUT_CONSENTS;

    return SUBSCRIPTION_CHECKOUT_CONSENTS;
};

/**
 * One piece of the consent sentence: either words, or a document to open.
 *
 * The sentence used to be a single string, which is why the two documents it
 * names were unreachable from the checkout. Segments keep the copy in one place
 * and let the component turn a named document into a link.
 */
export type ConsentSegment = string | { label: string; href: string };

const TERMS: ConsentSegment = {
    label: 'regulamin',
    href: legalRoutes.terms.format(),
};

const REFUNDS: ConsentSegment = {
    label: 'zasady płatności i zwrotów',
    href: legalRoutes.refunds.format(),
};

export const getConsentSegments = (
    sourceType?: PaymentCheckoutSourceType,
): ConsentSegment[] => {
    if (sourceType === 'driver_zone_material') {
        return [
            'Akceptuję ',
            TERMS,
            ', ',
            REFUNDS,
            ' i rozpoczęcie świadczenia dostępu cyfrowego. Wiem, że po rozpoczęciu dostępu do materiału zwrot nie jest standardowym procesem.',
        ];
    }

    if (sourceType === 'school_service') {
        return [
            'Akceptuję ',
            TERMS,
            ', ',
            REFUNDS,
            ' i warunki realizacji usługi przez szkołę jazdy. Wiem, że szczegóły terminu lub realizacji mogą wymagać kontaktu ze szkołą po zakupie.',
        ];
    }

    return [
        'Akceptuję ',
        TERMS,
        ', ',
        REFUNDS,
        ' i rozpoczęcie świadczenia dostępu cyfrowego. Wiem, że anulowanie subskrypcji zatrzymuje kolejne odnowienia, ale nie skraca bieżącego opłaconego okresu.',
    ];
};

export const createCheckoutIdempotencyKey = () => {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
        return `checkout-${crypto.randomUUID()}`;
    }

    return `checkout-${Date.now()}-${Math.random().toString(36).slice(2)}`;
};
