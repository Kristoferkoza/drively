import { type Payment } from './api';
import {
    canComplain,
    formatAmount,
    getBillingPeriodLabel,
    getPaymentDetail,
    getPaymentStatus,
} from './presentation';

const payment = (overrides: Partial<Payment> = {}): Payment => ({
    uuid: 'payment-1',
    productName: 'Kurs kat. B',
    sourceLabel: 'OSK Start',
    status: 'SUCCEEDED',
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
        expect(formatAmount(300000, 'PLN')).toBe('3000,00 zł');
        expect(formatAmount(4999, 'PLN')).toBe('49,99 zł');
        expect(formatAmount(0, 'PLN')).toBe('0,00 zł');
    });

    it('leaves an unfamiliar currency as its code', () => {
        expect(formatAmount(1000, 'EUR')).toBe('10,00 EUR');
    });
});

describe('getPaymentStatus', () => {
    it('separates a failure from a cancellation', () => {
        expect(getPaymentStatus('FAILED').variant).toBe('destructive');
        expect(getPaymentStatus('CANCELLED').variant).toBe('secondary');
    });

    it('degrades a status it has never seen instead of crashing', () => {
        expect(getPaymentStatus('CHARGED_BACK')).toEqual({
            label: 'CHARGED_BACK',
            variant: 'secondary',
        });
    });
});

describe('getPaymentDetail', () => {
    it('says why a payment failed, not just that it did', () => {
        // The learner who tried and got nothing is certain they paid;
        // "Nieudane" alone does not tell them what to change.
        expect(
            getPaymentDetail(
                payment({
                    status: 'FAILED',
                    failureReason: 'Bank odrzucił transakcję.',
                }),
            ),
        ).toBe('Bank odrzucił transakcję.');
    });

    it('states how much came back when part of it did', () => {
        expect(
            getPaymentDetail(
                payment({
                    status: 'PARTIALLY_REFUNDED',
                    refundedAmount: 50000,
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
