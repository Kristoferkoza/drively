import type { BadgeVariant } from '@/components/ui/badge';

import type { StatusPresentation } from '@/lib/status/presentation';
import { safeGet } from '@/utils/safe-get';

import type { PaymentCheckoutSession } from '../schemas';

type PaymentCheckoutStatus = PaymentCheckoutSession['status'];

const PAYMENT_CHECKOUT_STATUS: Record<
    PaymentCheckoutStatus,
    StatusPresentation
> = {
    PENDING: { label: 'Oczekuje', variant: 'pending' },
    REQUIRES_ACTION: { label: 'Wymaga działania', variant: 'pending' },
    SUCCEEDED: { label: 'Opłacona', variant: 'success' },
    FAILED: { label: 'Odrzucona', variant: 'destructive' },
    CANCELLED: { label: 'Anulowana', variant: 'destructive' },
    EXPIRED: { label: 'Wygasła', variant: 'destructive' },
};

export const getPaymentCheckoutStatusLabel = (
    status: PaymentCheckoutStatus,
): string => safeGet(PAYMENT_CHECKOUT_STATUS, status)?.label ?? status;

/** "Wymaga działania" asks for a payment step the learner cannot take while online payments are off. */
export const showsCheckoutStatus = (
    status: PaymentCheckoutStatus,
    { onlinePaymentsEnabled }: { onlinePaymentsEnabled: boolean },
): boolean => status !== 'REQUIRES_ACTION' || onlinePaymentsEnabled;

export const getPaymentCheckoutStatusVariant = (
    status: PaymentCheckoutStatus,
): BadgeVariant =>
    safeGet(PAYMENT_CHECKOUT_STATUS, status)?.variant ?? 'secondary';

// Order and transaction statuses carry no badge tone of their own: they are
// read as plain text beside the session status, so they stay label maps.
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

/** A session may carry no order at all, and that is a different statement than any status. */
export const getPaymentOrderStatusLabel = (
    status: PaymentCheckoutSession['orderStatus'],
) =>
    status
        ? (safeGet(paymentOrderStatusLabels, status) ?? status)
        : 'Brak zamówienia';
