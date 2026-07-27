import type { BadgeVariant } from '@/components/ui/badge';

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

/**
 * Returns a user-facing label for a course payment status.
 */
export const getPaymentStatusLabel = (status: PaymentStatus): string => {
    switch (status) {
        case 'SUCCEEDED':
            return 'Opłacona';
        case 'PARTIALLY_REFUNDED':
            return 'Częściowo zwrócona';
        case 'REFUNDED':
            return 'Zwrócona';
        case 'FAILED':
            return 'Odrzucona';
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
        case 'SUCCEEDED':
            return 'Opłacony';
        case 'PARTIALLY_REFUNDED':
            return 'Częściowo zwrócony';
        case 'REFUNDED':
            return 'Zwrócony';
        case 'FAILED':
            return 'Odrzucona';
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
        case 'SUCCEEDED':
            return 'Opłacone';
        case 'PARTIALLY_REFUNDED':
            return 'Częściowo zwrócone';
        case 'REFUNDED':
            return 'Zwrócone';
        case 'FAILED':
            return 'Odrzucone';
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
        case 'PARTIALLY_REFUNDED':
        case 'REFUNDED':
            return 'warning';
        case 'FAILED':
            return 'destructive';
        case 'MISSING':
            return 'pending';
        default:
            return 'secondary';
    }
};
