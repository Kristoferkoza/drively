import { formatDate } from '@/lib/date';
import { formatPlnAmount } from '@/lib/money';

import { type Payment, type PaymentSubscription } from './api';

// Minor units to a Polish amount, grosze kept even when zero, because this is what a
// person was charged. The assumption that money is grosze throughout the module does
// not hold for `course_enrollment`, so the wider question is unsettled.
export function formatAmount(minorUnits: number, currency: string): string {
    return formatPlnAmount(minorUnits / 100, currency, { grosze: 'always' });
}

// A `course_enrollment` payment carries the offer's base price, so it is whole zloty
// rather than the minor units `formatAmount` assumes. It is still a payment, so it
// keeps its grosze on screen.
export function formatPaymentAmount(payment: Payment, amount: number): string {
    if (payment.sourceType === 'course_enrollment') {
        return formatPlnAmount(amount, payment.currency, { grosze: 'always' });
    }
    return formatAmount(amount, payment.currency);
}

type PaymentPresentation = {
    label: string;
    variant: 'success' | 'warning' | 'destructive' | 'pending' | 'secondary';
};

// Parity with web lib/payments/labels/checkout-sessions.ts, word and tone,
// pinned by validate-status-label-parity.mjs: a session is feminine there
// ("sesja"), so the forms follow.
const STATUS: Record<string, PaymentPresentation> = {
    PENDING: { label: 'Oczekuje', variant: 'pending' },
    REQUIRES_ACTION: { label: 'Wymaga działania', variant: 'pending' },
    SUCCEEDED: { label: 'Opłacona', variant: 'success' },
    FAILED: { label: 'Odrzucona', variant: 'destructive' },
    CANCELLED: { label: 'Anulowana', variant: 'destructive' },
    EXPIRED: { label: 'Wygasła', variant: 'destructive' },
};

// PaymentOrder.status, not CheckoutSessionStatus. These two used to sit in the
// map above, where nothing could ever reach them: a session never takes a
// refunded state, so they were labels for a value that does not occur.
const ORDER_STATE: Record<string, string> = {
    REFUNDED: 'Zwrócone',
    PARTIALLY_REFUNDED: 'Częściowo zwrócone',
};

export function getPaymentStatus(status: string): PaymentPresentation {
    return STATUS[status] ?? { label: status, variant: 'secondary' };
}

// Parity with web lib/payments/labels/complaints.ts.
const COMPLAINT_STATUS: Record<string, string> = {
    NEW: 'Nowa',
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

// Mirrors the backend statuses and the web labels, so a learner reads the same one
// on both platforms. `ACTIVE` never reaches the badge today, but it is listed so the
// map still degrades safely if that changes.
const SUBSCRIPTION_STATUS: Record<string, PaymentPresentation> = {
    ACTIVE: { label: 'Aktywna', variant: 'success' },
    CANCELLED: { label: 'Anulowana', variant: 'secondary' },
    EXPIRED: { label: 'Wygasła', variant: 'secondary' },
    PAST_DUE: { label: 'Wymaga płatności', variant: 'warning' },
};

export function getSubscriptionStatus(status: string): PaymentPresentation {
    return (
        SUBSCRIPTION_STATUS[status] ?? { label: status, variant: 'secondary' }
    );
}

// `EXPIRED` may quote `currentPeriodEnd` as the day access ended, because the expiry
// job sets that status only once the period is over. A full-refund cancellation
// revokes access without touching the field, so quoting it would print the future.
export function getSubscriptionDetail(
    subscription: PaymentSubscription,
): string {
    if (subscription.status === 'PAST_DUE') {
        return 'Płatność za bieżący okres nie powiodła się. Dostęp może zostać wstrzymany.';
    }
    if (subscription.status === 'CANCELLED') {
        return 'Subskrypcja została anulowana, dostęp z tego planu już nie obowiązuje.';
    }
    return `Dostęp zakończył się ${formatDate(subscription.currentPeriodEnd)}.`;
}

// Only a payment that took money can be complained about, and only once at a time: a
// second open ticket splits the school's answer across two threads. A settled one may
// be raised again, because a refund can go wrong after the first ticket closed.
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

// A failed payment says why: the learner who tried and got nothing is certain they
// paid. A refund says how much came back, because the amount above it no longer
// describes what happened.
export function getPaymentDetail(payment: Payment): string {
    if (payment.status === 'FAILED' && payment.failureReason) {
        return payment.failureReason;
    }
    if (payment.refundedAmount > 0) {
        // The badge above keeps reporting the session, which is the settled reading
        // on web too, so the word for what happened has to be here beside the amount,
        // or the card shows a success and a number and leaves them to be reconciled.
        const order = ORDER_STATE[payment.orderStatus];
        const amount = formatPaymentAmount(payment, payment.refundedAmount);
        return order ? `${order}: ${amount}` : `Zwrócono ${amount}`;
    }
    return payment.sourceLabel;
}
