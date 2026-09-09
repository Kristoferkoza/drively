import type { BadgeVariant } from '@/components/ui/badge';

import { safeGet } from '@/utils/safeGet';

import type { StatusPresentation } from './presentation';

// Course payment domain (CoursePayment): checkout session statuses
// (PENDING, EXPIRED, ...) have their own labels in lib/payments/labels.
export type PaymentStatus =
    'SUCCEEDED' | 'PARTIALLY_REFUNDED' | 'REFUNDED' | 'FAILED' | 'MISSING';

export const paymentStatusValues = [
    'SUCCEEDED',
    'PARTIALLY_REFUNDED',
    'REFUNDED',
    'FAILED',
    'MISSING',
] as const satisfies PaymentStatus[];

interface PaymentPresentation extends StatusPresentation {
    /** Masculine form, for a subject like "kurs" rather than "płatność". */
    masculineLabel: string;
    /** Plural form, for a filter chip naming a group of payments. */
    pluralLabel: string;
}

const PAYMENT_STATUS: Record<PaymentStatus, PaymentPresentation> = {
    SUCCEEDED: {
        label: 'Opłacona',
        masculineLabel: 'Opłacony',
        pluralLabel: 'Opłacone',
        variant: 'success',
    },
    PARTIALLY_REFUNDED: {
        label: 'Częściowo zwrócona',
        masculineLabel: 'Częściowo zwrócony',
        pluralLabel: 'Częściowo zwrócone',
        variant: 'warning',
    },
    REFUNDED: {
        label: 'Zwrócona',
        masculineLabel: 'Zwrócony',
        pluralLabel: 'Zwrócone',
        variant: 'warning',
    },
    FAILED: {
        label: 'Odrzucona',
        masculineLabel: 'Odrzucony',
        pluralLabel: 'Odrzucone',
        variant: 'destructive',
    },
    MISSING: {
        label: 'Brak płatności',
        masculineLabel: 'Brak płatności',
        pluralLabel: 'Brak płatności',
        variant: 'pending',
    },
};

export const getPaymentStatusLabel = (status: PaymentStatus): string =>
    safeGet(PAYMENT_STATUS, status)?.label ?? status;

export const getCoursePaymentStatusLabel = (status: PaymentStatus): string =>
    safeGet(PAYMENT_STATUS, status)?.masculineLabel ?? status;

export const getPaymentStatusFilterLabel = (status: PaymentStatus): string =>
    safeGet(PAYMENT_STATUS, status)?.pluralLabel ?? status;

export const getPaymentStatusVariant = (status: PaymentStatus): BadgeVariant =>
    safeGet(PAYMENT_STATUS, status)?.variant ?? 'secondary';

// The settlements page used to print a raw provider key on the screen that
// tells a school owner where their money goes, and an absent status fell back
// to the active one, so a school the provider had not confirmed read as
// confirmed. Absence is a state with its own name here, never a default. The
// maps mirror the backend choices, and a test fails if the two drift.
const SELLER_ONBOARDING_STATUS: Record<string, string> = {
    NOT_STARTED: 'nie rozpoczęta',
    PENDING: 'w toku',
    ACTIVE: 'zakończona',
    RESTRICTED: 'ograniczona',
};

export const getSellerOnboardingLabel = (status: string): string => {
    if (!status) return 'brak potwierdzenia';

    return safeGet(SELLER_ONBOARDING_STATUS, status) ?? 'status nieznany';
};

const PAYMENT_PROVIDER: Record<string, string> = {
    DEMO: 'środowisko demonstracyjne',
    PRZELEWY24: 'Przelewy24',
    MANUAL: 'rozliczenie ręczne',
    EXTERNAL: 'operator zewnętrzny',
};

export const getPaymentProviderLabel = (provider: string): string => {
    if (!provider) return 'operator nieprzypisany';

    return safeGet(PAYMENT_PROVIDER, provider) ?? 'operator nieznany';
};
