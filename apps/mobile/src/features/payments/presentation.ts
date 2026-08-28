import { formatDate } from '@/lib/date';
import { formatPlnAmount } from '@/lib/money';

import { type Payment, type PaymentSubscription } from './api';

/**
 * Minor units to a Polish amount: 30000 -> "300,00 zł".
 *
 * This function's long-standing assumption was "money is grosze all the way
 * through the payment module", but QA-MOBILE-024 disproved that for
 * `course_enrollment` (`formatPaymentAmount` below routes around it for that
 * source) and turned up early evidence it may be wrong for every other
 * source too - the demo payment catalog's prices
 * (`apps/backend/apps/payments/catalog.py`) read as whole zloty, and web
 * renders this same field without dividing. That wider question was not
 * settled and is out of this fix's scope (see the PR description); until it
 * is, every source other than `course_enrollment` keeps going through this
 * function unchanged. Fields outside the payment module entirely (a course
 * offer's price, for example) were already confirmed whole zloty and use
 * `formatPlnAmount` directly, never this function.
 */
export function formatAmount(minorUnits: number, currency: string): string {
    return formatPlnAmount(minorUnits / 100, currency);
}

/**
 * A payment's amount, in its real scale.
 *
 * A `course_enrollment` payment carries `CheckoutSession.amount` copied
 * straight from `SchoolCourseOffer.base_price`
 * (`apps/backend/apps/schools/serializers/enrollments/create.py`): whole
 * zloty, not the minor units `formatAmount` assumes (QA-MOBILE-024). Every
 * other source keeps going through `formatAmount` unchanged, not because
 * that has been confirmed correct, but because re-deriving the unit for the
 * rest of the payment module is out of this fix's scope.
 */
export function formatPaymentAmount(payment: Payment, amount: number): string {
    if (payment.sourceType === 'course_enrollment') {
        return formatPlnAmount(amount, payment.currency);
    }
    return formatAmount(amount, payment.currency);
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

// Mirrors PaymentSubscriptionStatus (apps/backend/apps/payments/choices.py)
// and the web labels (apps/web/src/lib/payments/labels/subscriptions.ts):
// same four states, same wording, so a learner reads the same status on both
// platforms. `ACTIVE` never reaches the badge today - SubscriptionCard shows
// the renewal line instead - but it is listed here so the map still degrades
// safely if that ever changes.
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

/**
 * The one line under a subscription that has stopped renewing.
 *
 * `EXPIRED` may quote `currentPeriodEnd` as the day access ended: the expiry
 * job only sets that status once the period is actually over, so the field is
 * in the past by construction. A full-refund `CANCELLED` revokes access the
 * moment the refund lands instead (`revoke_access_after_full_refund`) without
 * touching `currentPeriodEnd` at all, so that same field is usually still in
 * the future - quoting it here would print a future date in the past tense,
 * the same class of mismatch QA-MOBILE-011 reported, just inverted.
 */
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
        // The badge above keeps reporting the *session* ("Opłacone"), which is
        // the settled reading on web too: an order state carries no badge tone
        // of its own. So the word for what happened has to be here, beside the
        // amount, or the card shows a green success and a number and leaves the
        // reader to reconcile them.
        const order = ORDER_STATE[payment.orderStatus];
        const amount = formatPaymentAmount(payment, payment.refundedAmount);
        return order ? `${order}: ${amount}` : `Zwrócono ${amount}`;
    }
    return payment.sourceLabel;
}
