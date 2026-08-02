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

const paymentOrderStatusLabels = {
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

/**
 * The only status label that is not a plain map read: a session may carry no
 * order at all, and "no order yet" is a different statement than any status.
 */
export const getPaymentOrderStatusLabel = (
    status: PaymentCheckoutSession['orderStatus'],
) =>
    status
        ? // eslint-disable-next-line security/detect-object-injection -- status is the closed order-status union, so the key always exists in the map above.
          paymentOrderStatusLabels[status]
        : 'Brak zamówienia';
