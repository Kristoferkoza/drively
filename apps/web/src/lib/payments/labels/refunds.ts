import type { PaymentRefund } from '../schemas';

export const paymentRefundStatusLabels = {
    PENDING: 'Oczekuje',
    SUCCEEDED: 'Zrealizowany',
    FAILED: 'Nieudany',
    CANCELLED: 'Anulowany',
} as const satisfies Record<PaymentRefund['status'], string>;

export const paymentRefundTypeLabels = {
    WITHDRAWAL: 'Odstąpienie konsumenckie (14 dni)',
    SCHOOL_CANCELLATION: 'Anulowanie przez szkołę',
    LATE_CANCELLATION: 'Rezygnacja po terminie odstąpienia',
} as const satisfies Record<PaymentRefund['refundType'], string>;
