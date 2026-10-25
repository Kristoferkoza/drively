import { userEvent } from '@testing-library/react-native';

import {
    fetchPayments,
    fetchSubscriptions,
    type Payment,
    type PaymentSubscription,
} from '@/features/payments/api';
import { renderWithProviders, screen } from '@/test';

import PaymentsScreen from '../../app/(app)/profil/platnosci';

/**
 * What PaymentCard and SubscriptionCard pinned, asserted on the screen: a dead subscription
 * reading as healthy, an amount off by a factor of a hundred, a resolved complaint vanishing.
 */
jest.mock('expo-router', () => ({
    Stack: { Screen: () => null },
    router: { push: jest.fn() },
}));

jest.mock('@/features/payments/api', () => ({
    fetchPayments: jest.fn(),
    fetchSubscriptions: jest.fn(),
    cancelSubscription: jest.fn(),
}));

const mockedPayments = fetchPayments as jest.MockedFunction<
    typeof fetchPayments
>;
const mockedSubscriptions = fetchSubscriptions as jest.MockedFunction<
    typeof fetchSubscriptions
>;

const payment = (overrides: Partial<Payment> = {}): Payment => ({
    uuid: 'payment-1',
    productName: 'Kurs teorii',
    sourceLabel: '',
    sourceType: '',
    status: 'SUCCEEDED',
    amount: 15,
    currency: 'PLN',
    orderStatus: '',
    refundedAmount: 0,
    failureReason: '',
    createdAt: '2026-08-01T10:00:00+02:00',
    completedAt: '2026-08-01T10:00:05+02:00',
    billingDocuments: [],
    complaints: [],
    canComplain: true,
    checkoutUrl: '',
    ...overrides,
});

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
    canCancel: true,
    ...overrides,
});

const show = (payments: Payment[], subscriptions: PaymentSubscription[]) => {
    mockedPayments.mockResolvedValue(payments);
    mockedSubscriptions.mockResolvedValue(subscriptions);
    renderWithProviders(<PaymentsScreen />);
};

/** Details live one tap deeper, so a history of twelve is not a wall of buttons. */
const open = async (label: RegExp) => {
    const row = await screen.findByLabelText(label);
    await userEvent.press(row);
};

beforeEach(() => {
    jest.clearAllMocks();
});

describe('payments screen', () => {
    // A course-enrollment payment's `amount` is already whole
    // zloty (copied from `SchoolCourseOffer.base_price`), not the minor units
    // every other source is read as.
    it('shows a course-enrollment amount at its real zloty scale', async () => {
        show(
            [
                payment({
                    productName: 'Kurs B programowy',
                    sourceType: 'course_enrollment',
                    amount: 4960,
                }),
            ],
            [],
        );

        expect(await screen.findByText('4 960,00 zł')).toBeTruthy();
    });

    // Filing a second complaint used to hide the first one's
    // resolution note, because only `complaints[0]` was ever read.
    it('keeps a resolved complaint visible after a second one is filed', async () => {
        show(
            [
                payment({
                    canComplain: false,
                    complaints: [
                        {
                            uuid: 'complaint-2',
                            status: 'NEW',
                            subject: 'Nie zgadzam się z decyzją',
                            resolutionNote: '',
                        },
                        {
                            uuid: 'complaint-1',
                            status: 'RESOLVED',
                            subject: 'Proszę o zwrot',
                            resolutionNote:
                                'Demo: reklamacja zaakceptowana i zwrot utworzony przez support.',
                        },
                    ],
                }),
            ],
            [],
        );

        await open(/Kurs teorii/);

        expect(screen.getByText('Reklamacja: Nowa')).toBeTruthy();
        expect(
            screen.getByText(
                'Reklamacja: Rozwiązana · Demo: reklamacja zaakceptowana i zwrot utworzony przez support.',
            ),
        ).toBeTruthy();
    });

    it('offers a document for every sale document, not just the first', async () => {
        show(
            [
                payment({
                    billingDocuments: [
                        {
                            uuid: 'doc-2',
                            number: 'FV/2/2026',
                            documentType: 'INVOICE',
                            downloadUrl: 'https://example.test/fv-2.pdf',
                            issueDate: '2026-08-02',
                        },
                        {
                            uuid: 'doc-1',
                            number: 'RC/1/2026',
                            documentType: 'RECEIPT',
                            downloadUrl: 'https://example.test/rc-1.pdf',
                            issueDate: '2026-08-01',
                        },
                    ],
                }),
            ],
            [],
        );

        await open(/Kurs teorii/);

        expect(screen.getByText('Dokument FV/2/2026')).toBeTruthy();
        expect(screen.getByText('Dokument RC/1/2026')).toBeTruthy();
    });

    it('skips a document without a link instead of offering a dead button', async () => {
        show(
            [
                payment({
                    sourceLabel: 'Kurs B',
                    billingDocuments: [
                        {
                            uuid: 'doc-1',
                            number: 'RC/1/2026',
                            documentType: 'RECEIPT',
                            downloadUrl: '',
                            issueDate: '2026-08-01',
                        },
                    ],
                }),
            ],
            [],
        );

        await open(/Kurs teorii/);

        expect(screen.queryByText(/Dokument/)).toBeNull();
    });

    // The header's most authoritative slot must not assert that money moved on
    // a day it did not: a FAILED or PENDING session is not a payment.
    it('dates the last payment from one that actually succeeded', async () => {
        show(
            [
                payment({
                    uuid: 'failed',
                    status: 'FAILED',
                    completedAt: null,
                    createdAt: '2026-08-20T10:00:00+02:00',
                }),
                payment({
                    uuid: 'paid',
                    status: 'SUCCEEDED',
                    completedAt: '2026-08-05T10:00:00+02:00',
                }),
            ],
            [],
        );

        expect(await screen.findByText('05.08.2026')).toBeTruthy();
        expect(screen.queryByText('20.08.2026')).toBeNull();
    });
});

describe('subscriptions on the payments screen', () => {
    it('offers the cancel button for a healthy, renewing subscription', async () => {
        show([], [subscription()]);

        expect(await screen.findByText(/Kolejne odnowienie/)).toBeTruthy();
        expect(screen.getByText('Anuluj subskrypcję')).toBeTruthy();
    });

    it('shows the access-until date, not a cancel button, once renewal is off', async () => {
        show([], [subscription({ cancelAtPeriodEnd: true, canCancel: false })]);

        expect(await screen.findByText('Anulowana')).toBeTruthy();
        expect(screen.getByText(/Dostęp masz jeszcze do/)).toBeTruthy();
        expect(screen.queryByText('Anuluj subskrypcję')).toBeNull();
    });

    // A CANCELLED/EXPIRED/PAST_DUE subscription used to render
    // identically to an ACTIVE one, because `status` was never read.
    it('marks a fully cancelled subscription as dead, not renewing', async () => {
        show(
            [],
            [
                subscription({
                    status: 'CANCELLED',
                    cancelAtPeriodEnd: false,
                    canCancel: false,
                }),
            ],
        );

        expect(await screen.findByText('Anulowana')).toBeTruthy();
        expect(
            screen.getByText(
                'Subskrypcja została anulowana, dostęp z tego planu już nie obowiązuje.',
            ),
        ).toBeTruthy();
        expect(screen.queryByText(/Kolejne odnowienie/)).toBeNull();
        expect(screen.queryByText('Anuluj subskrypcję')).toBeNull();
    });

    // A full refund revokes access at once and never touches
    // `currentPeriodEnd`, so that date is usually still in the future on a
    // CANCELLED plan. Quoting it would print a future date in the past tense.
    it('does not quote a still-future period end as when a plan ended', async () => {
        show(
            [],
            [
                subscription({
                    status: 'CANCELLED',
                    canCancel: false,
                    currentPeriodEnd: '2026-12-31T00:00:00+01:00',
                }),
            ],
        );

        await screen.findByText('Anulowana');
        expect(screen.queryByText(/31\.12\.2026/)).toBeNull();
    });

    it('does not read a past period end as a future renewal', async () => {
        show(
            [],
            [
                subscription({
                    status: 'EXPIRED',
                    canCancel: false,
                    currentPeriodEnd: '2026-08-18T00:00:00+02:00',
                }),
            ],
        );

        expect(await screen.findByText('Wygasła')).toBeTruthy();
        expect(
            screen.getByText('Dostęp zakończył się 18.08.2026.'),
        ).toBeTruthy();
        expect(screen.queryByText('Anuluj subskrypcję')).toBeNull();
    });

    it('names a stalled payment instead of offering to cancel it', async () => {
        show([], [subscription({ status: 'PAST_DUE', canCancel: false })]);

        expect(await screen.findByText('Wymaga płatności')).toBeTruthy();
        expect(
            screen.getByText(
                'Płatność za bieżący okres nie powiodła się. Dostęp może zostać wstrzymany.',
            ),
        ).toBeTruthy();
        expect(screen.queryByText('Anuluj subskrypcję')).toBeNull();
    });
});
