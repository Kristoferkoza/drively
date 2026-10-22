import { z } from 'zod';

import type { BadgeVariant } from '@/components/ui/badge';

import { safeGet } from '@/utils/safe-get';

import type { StatusPresentation } from './presentation';

// Course payment domain (CoursePayment): checkout session statuses
// (PENDING, EXPIRED, ...) have their own labels in lib/payments/labels.
export const paymentStatusSchema = z.enum([
    'SUCCEEDED',
    'PARTIALLY_REFUNDED',
    'REFUNDED',
    'FAILED',
    'MISSING',
]);
export type PaymentStatus = z.infer<typeof paymentStatusSchema>;

export const paymentStatusValues = paymentStatusSchema.options;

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
    safeGet(PAYMENT_STATUS, status)?.variant ?? 'default';

// Where a course's money stands across instalments, the checkout and money paid
// before import; the backend derives it (`selectors/course_settlement.py`).
export const courseSettlementStateSchema = z.enum([
    'OVERDUE',
    'PAID',
    'PARTIALLY_PAID',
    'MISSING',
]);
export type CourseSettlementState = z.infer<typeof courseSettlementStateSchema>;

const COURSE_SETTLEMENT_STATE: Record<
    CourseSettlementState,
    Omit<PaymentPresentation, 'masculineLabel'>
> = {
    OVERDUE: {
        label: 'Zaległość',
        pluralLabel: 'Z zaległością',
        variant: 'destructive',
    },
    PAID: { label: 'Opłacona', pluralLabel: 'Opłacone', variant: 'success' },
    PARTIALLY_PAID: {
        label: 'Częściowo opłacona',
        pluralLabel: 'Częściowo opłacone',
        variant: 'warning',
    },
    MISSING: {
        label: 'Brak wpłat',
        pluralLabel: 'Brak wpłat',
        variant: 'pending',
    },
};

export const getCourseSettlementLabel = (
    state: CourseSettlementState,
): string => safeGet(COURSE_SETTLEMENT_STATE, state)?.label ?? state;

export const getCourseSettlementFilterLabel = (
    state: CourseSettlementState,
): string => safeGet(COURSE_SETTLEMENT_STATE, state)?.pluralLabel ?? state;

export const getCourseSettlementVariant = (
    state: CourseSettlementState,
): BadgeVariant =>
    safeGet(COURSE_SETTLEMENT_STATE, state)?.variant ?? 'default';

// An absent status used to fall back to the active one, so a school the provider
// had not confirmed read as confirmed. Absence is a state with its own name here,
// never a default. The maps mirror the backend choices and a test catches drift.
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

const SELLER_ACCOUNT_STATUS: Record<string, string> = {
    ACTIVE: 'Aktywne',
    NEEDS_VERIFICATION: 'Wymaga weryfikacji',
    DISABLED: 'Wyłączone',
};

// The backend sends an empty status for a school with no seller account.
export const getSellerAccountStatusLabel = (status: string): string => {
    if (!status) return 'Brak konta';

    return safeGet(SELLER_ACCOUNT_STATUS, status) ?? 'Status nieznany';
};

const PAYOUT_STATUS: Record<string, StatusPresentation> = {
    DRAFT: { label: 'W przygotowaniu', variant: 'default' },
    // Counted in the scheduled tile; the pending one is the net amount no payout covers yet.
    PENDING: { label: 'Zaplanowana', variant: 'pending' },
    PAID: { label: 'Wypłacona', variant: 'success' },
    FAILED: { label: 'Odrzucona', variant: 'destructive' },
    CANCELLED: { label: 'Anulowana', variant: 'default' },
};

export const getPayoutStatusLabel = (status: string): string =>
    safeGet(PAYOUT_STATUS, status)?.label ?? 'Status nieznany';

export const getPayoutStatusVariant = (status: string): BadgeVariant =>
    safeGet(PAYOUT_STATUS, status)?.variant ?? 'default';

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
