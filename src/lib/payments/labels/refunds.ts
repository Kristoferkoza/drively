import type { PaymentRefund } from '../schemas';

export const paymentRefundStatusLabels = {
    PENDING: 'Oczekuje',
    SUCCEEDED: 'Zrealizowany',
    FAILED: 'Nieudany',
    CANCELLED: 'Anulowany',
} as const satisfies Record<PaymentRefund['status'], string>;

export const getPaymentRefundStatusLabel = (
    status: PaymentRefund['status'],
) => {
    switch (status) {
        case 'PENDING':
            return paymentRefundStatusLabels.PENDING;
        case 'SUCCEEDED':
            return paymentRefundStatusLabels.SUCCEEDED;
        case 'FAILED':
            return paymentRefundStatusLabels.FAILED;
        case 'CANCELLED':
            return paymentRefundStatusLabels.CANCELLED;
        default: {
            const exhaustiveStatus: never = status;
            return exhaustiveStatus;
        }
    }
};
