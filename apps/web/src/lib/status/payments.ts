import type { BadgeVariant } from '@/components/ui/badge';

export type PaymentStatus =
    | 'PENDING'
    | 'REQUIRES_ACTION'
    | 'SUCCEEDED'
    | 'FAILED'
    | 'CANCELLED'
    | 'EXPIRED'
    | 'MISSING';

export const paymentStatusValues = [
    'PENDING',
    'REQUIRES_ACTION',
    'SUCCEEDED',
    'FAILED',
    'CANCELLED',
    'EXPIRED',
    'MISSING',
] as const satisfies PaymentStatus[];

/**
 * Returns a user-facing label for a course payment status.
 */
export const getPaymentStatusLabel = (status: PaymentStatus): string => {
    switch (status) {
        case 'PENDING':
            return 'Oczekuje';
        case 'REQUIRES_ACTION':
            return 'Wymaga działania';
        case 'SUCCEEDED':
            return 'Opłacona';
        case 'FAILED':
            return 'Odrzucona';
        case 'CANCELLED':
            return 'Anulowana';
        case 'EXPIRED':
            return 'Wygasła';
        case 'MISSING':
            return 'Brak płatności';
        default:
            return status;
    }
};

/**
 * Returns a user-facing label for a course payment status in masculine context.
 */
export const getCoursePaymentStatusLabel = (status: PaymentStatus): string => {
    switch (status) {
        case 'PENDING':
            return 'Oczekuje';
        case 'REQUIRES_ACTION':
            return 'Wymaga działania';
        case 'SUCCEEDED':
            return 'Opłacony';
        case 'FAILED':
            return 'Odrzucona';
        case 'CANCELLED':
            return 'Anulowana';
        case 'EXPIRED':
            return 'Wygasła';
        case 'MISSING':
            return 'Brak płatności';
        default:
            return status;
    }
};

/**
 * Returns a plural label for payment status filters.
 */
export const getPaymentStatusFilterLabel = (status: PaymentStatus): string => {
    switch (status) {
        case 'PENDING':
            return 'Oczekujące';
        case 'REQUIRES_ACTION':
            return 'Wymagające działania';
        case 'SUCCEEDED':
            return 'Opłacone';
        case 'FAILED':
            return 'Odrzucone';
        case 'CANCELLED':
            return 'Anulowane';
        case 'EXPIRED':
            return 'Wygasłe';
        case 'MISSING':
            return 'Brak płatności';
        default:
            return status;
    }
};

/**
 * Returns a badge variant for a course payment status.
 */
export const getPaymentStatusVariant = (
    status: PaymentStatus,
): BadgeVariant => {
    switch (status) {
        case 'SUCCEEDED':
            return 'success';
        case 'FAILED':
        case 'CANCELLED':
        case 'EXPIRED':
            return 'destructive';
        case 'PENDING':
        case 'REQUIRES_ACTION':
        case 'MISSING':
            return 'pending';
        default:
            return 'secondary';
    }
};
