import type { BadgeVariant } from '@/components/ui/badge';

export type PaymentStatus = 'SUCCEEDED' | 'FAILED' | 'MISSING';

export const paymentStatusValues = [
    'SUCCEEDED',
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
        case 'FAILED':
            return 'destructive';
        case 'MISSING':
            return 'pending';
        default:
            return 'secondary';
    }
};
