import { type Payment } from './api';

/**
 * Minor units to a Polish amount: 30000 -> "300,00 zł".
 *
 * Money is stored in grosze all the way through the payment module, so the
 * division happens once, here, at the last possible moment - a screen that
 * divides on its own is a screen that eventually forgets to.
 */
export function formatAmount(minorUnits: number, currency: string): string {
    const value = (minorUnits / 100).toFixed(2).replace('.', ',');
    return `${value} ${currency === 'PLN' ? 'zł' : currency}`;
}

type PaymentPresentation = {
    label: string;
    variant: 'success' | 'warning' | 'destructive' | 'pending' | 'secondary';
};

const STATUS: Record<string, PaymentPresentation> = {
    PENDING: { label: 'W trakcie', variant: 'pending' },
    REQUIRES_ACTION: { label: 'Wymaga potwierdzenia', variant: 'warning' },
    SUCCEEDED: { label: 'Opłacone', variant: 'success' },
    FAILED: { label: 'Nieudane', variant: 'destructive' },
    CANCELLED: { label: 'Anulowane', variant: 'secondary' },
    EXPIRED: { label: 'Wygasłe', variant: 'secondary' },
    REFUNDED: { label: 'Zwrócone', variant: 'secondary' },
    PARTIALLY_REFUNDED: { label: 'Częściowy zwrot', variant: 'secondary' },
};

export function getPaymentStatus(status: string): PaymentPresentation {
    return STATUS[status] ?? { label: status, variant: 'secondary' };
}

const COMPLAINT_STATUS: Record<string, string> = {
    NEW: 'Zgłoszona',
    IN_REVIEW: 'W weryfikacji',
    RESOLVED: 'Rozwiązana',
    REJECTED: 'Odrzucona',
    CANCELLED: 'Anulowana',
};

export function getComplaintStatusLabel(status: string): string {
    return COMPLAINT_STATUS[status] ?? status;
}

// Mirrors PaymentBillingPeriod (apps/backend/apps/payments/choices.py), the
// full set a subscription's price can carry, not just the periods today's
// catalog happens to sell.
const BILLING_PERIOD: Record<string, string> = {
    ONE_TIME: 'jednorazowo',
    TWO_WEEKS: 'co 2 tygodnie',
    MONTHLY: 'miesięcznie',
    QUARTERLY: 'kwartalnie',
    YEARLY: 'rocznie',
};

export function getBillingPeriodLabel(billingPeriod: string): string {
    return BILLING_PERIOD[billingPeriod] ?? billingPeriod;
}

/**
 * Whether a complaint about this payment still makes sense.
 *
 * Only a payment that actually took money can be complained about, and only
 * once at a time: a second open ticket on the same charge splits the school's
 * answer across two threads. A settled one may be raised again, because a
 * refund can go wrong after the first ticket closed.
 */
export function canComplain(payment: Payment): boolean {
    const paid =
        payment.status === 'SUCCEEDED' ||
        payment.status === 'PARTIALLY_REFUNDED';
    const openTicket = payment.complaints.some(
        (complaint) =>
            complaint.status === 'NEW' || complaint.status === 'IN_REVIEW',
    );

    return paid && !openTicket;
}

/**
 * The one line under the product name.
 *
 * A failed payment says why - the learner who tried and got nothing is certain
 * they paid, and "Nieudane" alone does not tell them what to change. A refund
 * says how much came back, because the original amount above it no longer
 * describes what happened.
 */
export function getPaymentDetail(payment: Payment): string {
    if (payment.status === 'FAILED' && payment.failureReason) {
        return payment.failureReason;
    }
    if (payment.refundedAmount > 0) {
        return `Zwrócono ${formatAmount(
            payment.refundedAmount,
            payment.currency,
        )}`;
    }
    return payment.sourceLabel;
}
