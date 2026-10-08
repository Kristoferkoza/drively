import type { PaymentStatus } from '@/lib/status/payments';
import { safeGet } from '@/utils/safe-get';

interface CoursePaymentNote {
    title: string;
    description: string;
}

// Only a refused payment needs words: every other status reads right as a label.
const PAYMENT_NOTE: Record<PaymentStatus, CoursePaymentNote | null> = {
    SUCCEEDED: null,
    PARTIALLY_REFUNDED: null,
    REFUNDED: null,
    FAILED: {
        title: 'Płatność nie przeszła',
        description:
            'Operator płatności jej nie potwierdził i nic nie zostało pobrane, więc kurs nie jest opłacony. Napisz do szkoły, jak dokończyć płatność.',
    },
    MISSING: null,
};

export const getCoursePaymentNote = (
    status: PaymentStatus,
): CoursePaymentNote | null => safeGet(PAYMENT_NOTE, status) ?? null;

const OVERDUE_INSTALLMENT_NOTE: CoursePaymentNote = {
    title: 'Rata po terminie',
    description:
        'Masz ratę po terminie. Płatności ustalasz ze szkołą, napisz, jak ją uregulować.',
};

// Payments run through the school, so an overdue instalment points at the conversation.
export const getOverdueInstallmentNote = (installments: {
    overdueCount: number;
}): CoursePaymentNote | null =>
    installments.overdueCount > 0 ? OVERDUE_INSTALLMENT_NOTE : null;
