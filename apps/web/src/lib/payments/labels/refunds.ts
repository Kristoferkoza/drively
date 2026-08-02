import type { PaymentRefund } from '../schemas';

export const paymentRefundStatusLabels = {
    PENDING: 'Oczekuje',
    SUCCEEDED: 'Zrealizowany',
    FAILED: 'Nieudany',
    CANCELLED: 'Anulowany',
} as const satisfies Record<PaymentRefund['status'], string>;
