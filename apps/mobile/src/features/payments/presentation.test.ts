import { type Payment, type PaymentSubscription } from './api';
import {
    canComplain,
    formatAmount,
    formatPaymentAmount,
    getBillingPeriodLabel,
    getPaymentDetail,
    getPaymentStatus,
    getSubscriptionDetail,
    getSubscriptionStatus,
} from './presentation';

const subscription = (
    overrides: Partial<PaymentSubscription> = {},
): PaymentSubscription => ({
    uuid: 'sub-1',
    productName: 'Nauka teorii',
    status: 'ACTIVE',
    amount: 4999,
    currency: 'PLN',
    billingPeriod: 'MONTHLY',
    currentPeriodEnd: '2026-09-16T00:00:00+02:00',
    cancelAtPeriodEnd: false,
    ...overrides,
});

const payment = (overrides: Partial<Payment> = {}): Payment => ({
    uuid: 'payment-1',
    productName: 'Kurs kat. B',
    sourceLabel: 'OSK Start',
    sourceType: '',
    status: 'SUCCEEDED',
    orderStatus: '',
    amount: 300000,
    currency: 'PLN',
    refundedAmount: 0,
    failureReason: '',
    createdAt: '2026-07-01T10:00:00+02:00',
    completedAt: '2026-07-01T10:01:00+02:00',
    billingDocuments: [],
    complaints: [],
    checkoutUrl: '/platnosci/payment-1',
    ...overrides,
});

describe('formatAmount', () => {
    it('turns minor units into a Polish amount', () => {
        // Money is grosze all the way through the payment module; a screen that
        // divides on its own eventually forgets to.
        expect(formatAmount(300000, 'PLN')).toBe('3 000,00 zł');
        expect(formatAmount(4999, 'PLN')).toBe('49,99 zł');
        expect(formatAmount(0, 'PLN')).toBe('0,00 zł');
    });

    it('leaves an unfamiliar currency as its code', () => {
        expect(formatAmount(1000, 'EUR')).toBe('10,00 EUR');
    });
});

describe('formatPaymentAmount', () => {
    // A course-enrollment payment's `amount` is copied straight from the offer's
    // base price, already whole zloty, not the minor units the rest of the module
    // uses.
    it('reads a course-enrollment amount as whole zloty', () => {
        expect(
            formatPaymentAmount(
                payment({ sourceType: 'course_enrollment', amount: 4960 }),
                4960,
            ),
        ).toBe('4 960,00 zł');
    });

    // Every other source keeps the historical, unverified minor-units reading
    // unchanged: this pins the current behaviour, not a claim that it is correct.
    it('leaves every other source on the unchanged formatAmount path', () => {
        expect(
            formatPaymentAmount(
                payment({ sourceType: '', amount: 4900 }),
                4900,
            ),
        ).toBe('49,00 zł');
    });
});

describe('getPaymentStatus', () => {
    it('tells a failure from a cancellation by its word, both in the destructive tone like web', () => {
        expect(getPaymentStatus('FAILED')).toEqual({
            label: 'Odrzucona',
            variant: 'destructive',
        });
        expect(getPaymentStatus('CANCELLED')).toEqual({
            label: 'Anulowana',
            variant: 'destructive',
        });
    });

    it('degrades a status it has never seen instead of crashing', () => {
        expect(getPaymentStatus('CHARGED_BACK')).toEqual({
            label: 'CHARGED_BACK',
            variant: 'secondary',
        });
    });
});

describe('getSubscriptionStatus', () => {
    it('names every status PaymentSubscription can carry, in the same words as web', () => {
        // apps/backend/apps/payments/choices.py: PaymentSubscriptionStatus has
        // four members; apps/web/src/lib/payments/labels/subscriptions.ts uses
        // the same wording, so a learner reads the same status on both platforms.
        expect(getSubscriptionStatus('ACTIVE')).toEqual({
            label: 'Aktywna',
            variant: 'success',
        });
        expect(getSubscriptionStatus('CANCELLED')).toEqual({
            label: 'Anulowana',
            variant: 'secondary',
        });
        expect(getSubscriptionStatus('EXPIRED')).toEqual({
            label: 'Wygasła',
            variant: 'secondary',
        });
        expect(getSubscriptionStatus('PAST_DUE')).toEqual({
            label: 'Wymaga płatności',
            variant: 'warning',
        });
    });

    it('degrades a status it has never seen instead of crashing', () => {
        expect(getSubscriptionStatus('TRIALING')).toEqual({
            label: 'TRIALING',
            variant: 'secondary',
        });
    });
});

describe('getSubscriptionDetail', () => {
    it('reports when access actually ended for an expired subscription', () => {
        expect(
            getSubscriptionDetail(
                subscription({
                    status: 'EXPIRED',
                    currentPeriodEnd: '2026-08-18T00:00:00+02:00',
                }),
            ),
        ).toBe('Dostęp zakończył się 18.08.2026.');
    });

    // A full refund revokes access immediately and never touches `currentPeriodEnd`,
    // so on a cancelled subscription that field is usually still in the future.
    // Quoting it as the end of access would print a future date in the past tense.
    it('never quotes currentPeriodEnd for a refund-cancelled subscription', () => {
        const detail = getSubscriptionDetail(
            subscription({
                status: 'CANCELLED',
                currentPeriodEnd: '2026-12-31T00:00:00+01:00',
            }),
        );

        expect(detail).toBe(
            'Subskrypcja została anulowana, dostęp z tego planu już nie obowiązuje.',
        );
        expect(detail).not.toContain('31.12.2026');
    });

    it('names the failed payment for a past-due subscription instead of a date', () => {
        expect(
            getSubscriptionDetail(subscription({ status: 'PAST_DUE' })),
        ).toBe(
            'Płatność za bieżący okres nie powiodła się. Dostęp może zostać wstrzymany.',
        );
    });
});

describe('getPaymentDetail', () => {
    it('says why a payment failed, not just that it did', () => {
        // The learner who tried and got nothing is certain they paid;
        // "Odrzucona" alone does not tell them what to change.
        expect(
            getPaymentDetail(
                payment({
                    status: 'FAILED',
                    failureReason: 'Bank odrzucił transakcję.',
                }),
            ),
        ).toBe('Bank odrzucił transakcję.');
    });

    it('names the refund state beside the amount, since the badge cannot', () => {
        // The badge reports the session, which stays "Opłacona" through a
        // refund: CheckoutSessionStatus has no refunded value to move to.
        expect(
            getPaymentDetail(
                payment({
                    orderStatus: 'PARTIALLY_REFUNDED',
                    refundedAmount: 50000,
                }),
            ),
        ).toBe('Częściowo zwrócone: 500,00 zł');

        expect(
            getPaymentDetail(
                payment({
                    orderStatus: 'REFUNDED',
                    refundedAmount: 50000,
                }),
            ),
        ).toBe('Zwrócone: 500,00 zł');
    });

    it('still states the amount when the order state is one it does not know', () => {
        expect(
            getPaymentDetail(
                payment({
                    orderStatus: 'SOMETHING_NEW',
                    refundedAmount: 50000,
                }),
            ),
        ).toBe('Zwrócono 500,00 zł');
    });

    it('states a course-enrollment refund at its real zloty scale too', () => {
        expect(
            getPaymentDetail(
                payment({
                    sourceType: 'course_enrollment',
                    status: 'PARTIALLY_REFUNDED',
                    refundedAmount: 500,
                }),
            ),
        ).toBe('Zwrócono 500,00 zł');
    });

    it('falls back to what was bought', () => {
        expect(getPaymentDetail(payment())).toBe('OSK Start');
    });
});

describe('getBillingPeriodLabel', () => {
    it('names every period the backend can send, not just the common ones', () => {
        // apps/backend/apps/payments/choices.py: PaymentBillingPeriod has five
        // members; TWO_WEEKS and ONE_TIME used to fall through to their raw code.
        expect(getBillingPeriodLabel('ONE_TIME')).toBe('jednorazowo');
        expect(getBillingPeriodLabel('TWO_WEEKS')).toBe('co 2 tygodnie');
        expect(getBillingPeriodLabel('MONTHLY')).toBe('miesięcznie');
        expect(getBillingPeriodLabel('QUARTERLY')).toBe('kwartalnie');
        expect(getBillingPeriodLabel('YEARLY')).toBe('rocznie');
    });

    it('degrades a period it has never seen instead of crashing', () => {
        expect(getBillingPeriodLabel('BIENNIAL')).toBe('BIENNIAL');
    });
});

describe('canComplain', () => {
    it('only offers a complaint about money that actually moved', () => {
        expect(canComplain(payment({ status: 'SUCCEEDED' }))).toBe(true);
        expect(canComplain(payment({ status: 'PENDING' }))).toBe(false);
        expect(canComplain(payment({ status: 'FAILED' }))).toBe(false);
    });

    it('refuses a second open ticket on the same charge', () => {
        // Two open tickets split the answer across two threads.
        const open = payment({
            complaints: [
                {
                    uuid: 'c1',
                    status: 'IN_REVIEW',
                    subject: '',
                    resolutionNote: '',
                },
            ],
        });

        expect(canComplain(open)).toBe(false);
    });

    it('lets a settled case be raised again', () => {
        // A refund can go wrong after the first ticket closed.
        const settled = payment({
            complaints: [
                {
                    uuid: 'c1',
                    status: 'RESOLVED',
                    subject: '',
                    resolutionNote: '',
                },
            ],
        });

        expect(canComplain(settled)).toBe(true);
    });
});
