import type { PaymentCheckoutSession } from '../schemas';
import type { PaymentBadgeVariant } from './types';

export const paymentCheckoutStatusLabels = {
    PENDING: 'Oczekuje',
    REQUIRES_ACTION: 'Wymaga działania',
    SUCCEEDED: 'Opłacona',
    FAILED: 'Odrzucona',
    CANCELLED: 'Anulowana',
    EXPIRED: 'Wygasła',
} as const satisfies Record<PaymentCheckoutSession['status'], string>;

export const paymentCheckoutStatusVariants = {
    PENDING: 'pending',
    REQUIRES_ACTION: 'pending',
    SUCCEEDED: 'success',
    FAILED: 'destructive',
    CANCELLED: 'destructive',
    EXPIRED: 'destructive',
} as const satisfies Record<
    PaymentCheckoutSession['status'],
    PaymentBadgeVariant
>;

export const paymentOrderStatusLabels = {
    DRAFT: 'Szkic',
    PENDING_PAYMENT: 'Oczekuje na płatność',
    PAID: 'Opłacone',
    FAILED: 'Odrzucone',
    CANCELLED: 'Anulowane',
    EXPIRED: 'Wygasłe',
    REFUNDED: 'Zwrócone',
    PARTIALLY_REFUNDED: 'Częściowo zwrócone',
} as const satisfies Record<
    NonNullable<PaymentCheckoutSession['orderStatus']>,
    string
>;

export const paymentTransactionStatusLabels = {
    CREATED: 'Utworzona',
    REQUIRES_ACTION: 'Wymaga potwierdzenia',
    SUCCEEDED: 'Potwierdzona',
    FAILED: 'Nieudana',
    CANCELLED: 'Anulowana',
    EXPIRED: 'Wygasła',
    REFUNDED: 'Zwrócona',
} as const satisfies Record<
    NonNullable<PaymentCheckoutSession['latestTransactionStatus']>,
    string
>;

export const getPaymentOrderStatusLabel = (
    status: PaymentCheckoutSession['orderStatus'],
) => {
    if (!status) {
        return 'Brak zamówienia';
    }

    switch (status) {
        case 'DRAFT':
            return paymentOrderStatusLabels.DRAFT;
        case 'PENDING_PAYMENT':
            return paymentOrderStatusLabels.PENDING_PAYMENT;
        case 'PAID':
            return paymentOrderStatusLabels.PAID;
        case 'FAILED':
            return paymentOrderStatusLabels.FAILED;
        case 'CANCELLED':
            return paymentOrderStatusLabels.CANCELLED;
        case 'EXPIRED':
            return paymentOrderStatusLabels.EXPIRED;
        case 'REFUNDED':
            return paymentOrderStatusLabels.REFUNDED;
        case 'PARTIALLY_REFUNDED':
            return paymentOrderStatusLabels.PARTIALLY_REFUNDED;
        default: {
            const exhaustiveStatus: never = status;
            return exhaustiveStatus;
        }
    }
};
