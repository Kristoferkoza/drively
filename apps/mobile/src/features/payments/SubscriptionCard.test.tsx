import { renderWithProviders, screen } from '@/test';

import { SubscriptionCard } from './SubscriptionCard';
import { type PaymentSubscription } from './api';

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

const onError = () => {};

describe('SubscriptionCard', () => {
    it('offers the cancel button for a healthy, renewing subscription', () => {
        renderWithProviders(
            <SubscriptionCard
                subscription={subscription()}
                onError={onError}
            />,
        );

        expect(screen.getByText(/Odnawia się miesięcznie/)).toBeTruthy();
        expect(screen.getByText(/Kolejne odnowienie/)).toBeTruthy();
        expect(screen.getByText('Anuluj subskrypcję')).toBeTruthy();
        expect(screen.queryByText('Aktywna')).toBeNull();
    });

    it('shows the access-until date, not a cancel button, once renewal is off', () => {
        renderWithProviders(
            <SubscriptionCard
                subscription={subscription({ cancelAtPeriodEnd: true })}
                onError={onError}
            />,
        );

        expect(screen.getByText('Anulowana')).toBeTruthy();
        expect(screen.getByText(/Dostęp masz jeszcze do/)).toBeTruthy();
        expect(screen.queryByText('Anuluj subskrypcję')).toBeNull();
    });

    // QA-MOBILE-011: a CANCELLED/EXPIRED/PAST_DUE subscription used to render
    // identically to an ACTIVE one, `status` from the API was never read.
    it('marks a fully cancelled subscription as dead, not renewing', () => {
        renderWithProviders(
            <SubscriptionCard
                subscription={subscription({
                    status: 'CANCELLED',
                    cancelAtPeriodEnd: false,
                })}
                onError={onError}
            />,
        );

        expect(screen.getByText('Anulowana')).toBeTruthy();
        expect(
            screen.getByText(
                'Subskrypcja została anulowana, dostęp z tego planu już nie obowiązuje.',
            ),
        ).toBeTruthy();
        expect(screen.queryByText(/Kolejne odnowienie/)).toBeNull();
        expect(screen.queryByText(/Odnawia się/)).toBeNull();
        expect(screen.queryByText('Anuluj subskrypcję')).toBeNull();
    });

    // A full refund revokes access immediately and never touches
    // `currentPeriodEnd`, so that field is usually still in the future on a
    // CANCELLED subscription. Quoting it as "access ended on <date>" would
    // print a future date in the past tense - the inverse of this same card's
    // original bug - so the CANCELLED copy must not reference it at all.
    it('does not quote a still-future period end as when a cancelled subscription ended', () => {
        renderWithProviders(
            <SubscriptionCard
                subscription={subscription({
                    status: 'CANCELLED',
                    currentPeriodEnd: '2026-12-31T00:00:00+01:00',
                })}
                onError={onError}
            />,
        );

        expect(screen.queryByText(/31\.12\.2026/)).toBeNull();
    });

    it('does not read a past period end on an expired subscription as a future renewal', () => {
        renderWithProviders(
            <SubscriptionCard
                subscription={subscription({
                    status: 'EXPIRED',
                    currentPeriodEnd: '2026-08-18T00:00:00+02:00',
                })}
                onError={onError}
            />,
        );

        expect(screen.getByText('Wygasła')).toBeTruthy();
        expect(
            screen.getByText('Dostęp zakończył się 18.08.2026.'),
        ).toBeTruthy();
        expect(screen.queryByText(/Kolejne odnowienie/)).toBeNull();
        expect(screen.queryByText('Anuluj subskrypcję')).toBeNull();
    });

    it('names a failed payment instead of offering to cancel a renewal that already stalled', () => {
        renderWithProviders(
            <SubscriptionCard
                subscription={subscription({ status: 'PAST_DUE' })}
                onError={onError}
            />,
        );

        expect(screen.getByText('Wymaga płatności')).toBeTruthy();
        expect(
            screen.getByText(
                'Płatność za bieżący okres nie powiodła się. Dostęp może zostać wstrzymany.',
            ),
        ).toBeTruthy();
        expect(screen.queryByText('Anuluj subskrypcję')).toBeNull();
    });
});
