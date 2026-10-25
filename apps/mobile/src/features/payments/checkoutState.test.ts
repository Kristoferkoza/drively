import { type Payment } from './api';
import { getCheckoutView, nextPollDelayMs } from './checkoutState';

const payment = (status: string, failureReason = ''): Payment => ({
    uuid: 'payment-1',
    productName: 'Teoria online',
    sourceLabel: '',
    sourceType: '',
    status,
    orderStatus: '',
    amount: 4999,
    currency: 'PLN',
    refundedAmount: 0,
    failureReason,
    createdAt: '2026-07-29T10:00:00+02:00',
    completedAt: null,
    billingDocuments: [],
    complaints: [],
    canComplain: true,
    checkoutUrl: '/platnosci/payment-1',
});

describe('getCheckoutView', () => {
    it('treats an unconfirmed payment as pending, never as done', () => {
        // The return from the provider proves nothing - only the webhook does.
        // Saying "gotowe" at this moment would be a promise nobody made.
        const view = getCheckoutView(payment('PENDING'));

        expect(view.stage).toBe('pending');
        expect(view.keepChecking).toBe(true);
        expect(view.description).toMatch(/nie jest jeszcze potwierdzeniem/);
    });

    it('treats a status it has never seen as pending, not as success', () => {
        // Fail towards "we do not know yet": granting access on an unknown
        // status is the one mistake that cannot be walked back.
        const view = getCheckoutView(payment('SOMETHING_NEW'));

        expect(view.stage).toBe('pending');
        expect(view.keepChecking).toBe(true);
    });

    it('stops asking once the answer can no longer change', () => {
        expect(getCheckoutView(payment('SUCCEEDED')).keepChecking).toBe(false);
        expect(getCheckoutView(payment('CANCELLED')).keepChecking).toBe(false);
        expect(getCheckoutView(payment('FAILED')).keepChecking).toBe(false);
    });

    it('keeps the provider page open only where it still leads somewhere', () => {
        expect(getCheckoutView(payment('SUCCEEDED')).canReopen).toBe(false);
        expect(getCheckoutView(payment('REQUIRES_ACTION')).canReopen).toBe(
            true,
        );
        expect(getCheckoutView(payment('CANCELLED')).canReopen).toBe(true);
    });

    it('repeats the bank reason instead of a generic failure', () => {
        expect(
            getCheckoutView(payment('FAILED', 'Bank odrzucił transakcję.'))
                .description,
        ).toBe('Bank odrzucił transakcję.');
    });

    it('says nothing was taken when the learner backed out', () => {
        expect(getCheckoutView(payment('CANCELLED')).description).toMatch(
            /Nic nie zostało pobrane/,
        );
    });
});

describe('nextPollDelayMs', () => {
    it('backs off so a stuck payment does not hammer the API', () => {
        expect(nextPollDelayMs(0)).toBe(2_000);
        expect(nextPollDelayMs(1)).toBe(4_000);
        expect(nextPollDelayMs(3)).toBe(16_000);
    });

    it('stops growing at half a minute', () => {
        expect(nextPollDelayMs(10)).toBe(30_000);
    });
});
