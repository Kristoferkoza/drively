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
        // Feminine on purpose here only because that is what shipped: the
        // masculine column reads "Odrzucona" next to "Opłacony" and "Zwrócony".
        // Preserved verbatim rather than corrected, because this change moves
        // copy between structures and does not decide what the copy says.
        masculineLabel: 'Odrzucona',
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
