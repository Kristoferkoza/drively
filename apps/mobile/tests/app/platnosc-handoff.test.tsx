import { router } from 'expo-router';

import { fetchPayment, type Payment } from '@/features/payments/api';
import { openCheckout } from '@/features/payments/openCheckout';
import { keys } from '@/lib/query/keys';
import {
    createTestQueryClient,
    fireEvent,
    renderWithProviders,
    screen,
    waitFor,
} from '@/test';

import CheckoutHandoffScreen from '../../app/(app)/platnosc/[uuid]';

/**
 * What the checkout handoff screen must not get wrong.
 *
 * Two of these are the defects the rebuild shipped with. The screen kept a
 * private copy of the status system's tone-to-glyph map, so a cancelled
 * session grew a glyph web does not draw, and it rendered the header outside
 * the loading gate with an empty `stats`, so the header grew by a whole row the
 * moment the fetch landed and pushed the outcome down under the reader's thumb.
 * Both are invisible to a type checker and to a reader of the diff, which is
 * why they are asserted here.
 *
 * The rest is the contract the screen has always carried: the return from the
 * provider proves nothing, only the server's answer does, so every action ends
 * in another read.
 */
jest.mock('expo-router', () => ({
    Stack: { Screen: () => null },
    router: { replace: jest.fn() },
    useLocalSearchParams: () => ({ uuid: 'payment-1' }),
}));

jest.mock('@/features/payments/api', () => ({
    fetchPayment: jest.fn(),
}));

jest.mock('@/features/payments/openCheckout', () => ({
    openCheckout: jest.fn(),
}));

const mockedFetch = fetchPayment as jest.MockedFunction<typeof fetchPayment>;
const mockedOpen = openCheckout as jest.MockedFunction<typeof openCheckout>;
const mockedReplace = router.replace as jest.MockedFunction<
    typeof router.replace
>;

const payment = (overrides: Partial<Payment> = {}): Payment => ({
    uuid: 'payment-1',
    productName: 'Kurs teorii',
    sourceLabel: 'Zapisy na kurs',
    sourceType: '',
    status: 'SUCCEEDED',
    amount: 15000,
    currency: 'PLN',
    orderStatus: '',
    refundedAmount: 0,
    failureReason: '',
    createdAt: '2026-08-01T10:00:00+02:00',
    completedAt: '2026-08-01T10:00:05+02:00',
    billingDocuments: [],
    complaints: [],
    checkoutUrl: '',
    ...overrides,
});

const show = (data: Payment) => {
    mockedFetch.mockResolvedValue(data);
    mockedOpen.mockResolvedValue(undefined);
    renderWithProviders(<CheckoutHandoffScreen />);
};

describe('checkout handoff screen', () => {
    // The header stands above the gate in every state, so it has to hold the
    // height of the row it is going to grow. Without the reservation the stats
    // row appears the instant the answer lands and shoves everything below it
    // down (DESIGN.md §6, "loading bez skakania layoutu").
    it('reserves the header stats row while the payment is loading', async () => {
        show(payment());

        expect(screen.getByLabelText('Wczytuję dane płatności')).toBeTruthy();
        expect(
            screen.queryByTestId('screen-header-stats', {
                includeHiddenElements: true,
            }),
        ).toBeNull();

        expect(await screen.findByText('150,00 zł')).toBeTruthy();
        expect(screen.queryByLabelText('Wczytuję dane płatności')).toBeNull();
        expect(
            screen.getByTestId('screen-header-stats', {
                includeHiddenElements: true,
            }),
        ).toBeTruthy();
    });

    // The label comes from the payment module's own status table, the same one
    // the list and web read, and the sentence from the checkout view. A screen
    // that starts naming statuses itself is the first half of the divergence
    // this test exists to catch; the second half is the glyph, which only
    // `Badge` may decide (DESIGN.md §5, "Kolor i status").
    it.each([
        ['SUCCEEDED', 'Opłacona', 'Płatność zaksięgowana'],
        ['CANCELLED', 'Anulowana', 'Płatność przerwana'],
        ['EXPIRED', 'Wygasła', 'Płatność przerwana'],
    ])(
        'names %s with the shared label and its own sentence',
        async (status, label, sentence) => {
            show(payment({ status }));

            expect(await screen.findByText(label)).toBeTruthy();
            expect(screen.getByText(sentence)).toBeTruthy();
        },
    );

    // The session stays "Opłacona" after money comes back, on web as well, so
    // the refund can only be carried by words - and the feature already
    // distinguishes a partial refund from a full one.
    it('names a partial refund as partial', async () => {
        show(
            payment({
                orderStatus: 'PARTIALLY_REFUNDED',
                refundedAmount: 5000,
            }),
        );

        expect(
            await screen.findByText('Częściowo zwrócone: 50,00 zł'),
        ).toBeTruthy();
    });

    // `createdAt` is when the checkout was opened, never when it was paid. A
    // row labelled "Zapłacono" with nothing in it would claim a moment the
    // server never confirmed.
    it('leaves out the payment moment the server never confirmed', async () => {
        show(payment({ status: 'PENDING', completedAt: null }));

        expect(await screen.findByText('Rozpoczęto')).toBeTruthy();
        expect(screen.queryByText('Zapłacono')).toBeNull();
    });

    it('re-reads the answer after the provider page closes, never infers it', async () => {
        show(
            payment({
                status: 'REQUIRES_ACTION',
                completedAt: null,
                checkoutUrl: '/platnosci/payment-1',
            }),
        );

        fireEvent.press(
            await screen.findByRole('button', {
                name: 'Dokończ płatność',
            }),
        );

        expect(mockedOpen).toHaveBeenCalledWith('/platnosci/payment-1');
        await waitFor(() => expect(mockedFetch).toHaveBeenCalledTimes(2));
    });

    it('offers no reopen without an address to reopen', async () => {
        show(payment({ status: 'FAILED', completedAt: null, checkoutUrl: '' }));

        expect(
            await screen.findByText('Płatność nie doszła do skutku'),
        ).toBeTruthy();
        expect(
            screen.queryByRole('button', { name: 'Otwórz stronę płatności' }),
        ).toBeNull();
    });

    // A deep link and a notification both open this screen as the root of the
    // stack: with no back arrow behind it and a retry that cannot succeed, the
    // only way out would be leaving the app (QA-MOBILE-029).
    it('offers a way out when the payment cannot be read at all', async () => {
        mockedFetch.mockRejectedValue(new Error('network'));
        renderWithProviders(<CheckoutHandoffScreen />);

        expect(
            await screen.findByText('Nie udało się sprawdzić stanu płatności.'),
        ).toBeTruthy();

        fireEvent.press(
            screen.getByRole('button', { name: 'Wróć do płatności' }),
        );
        expect(mockedReplace).toHaveBeenCalledWith('/profil/platnosci');
    });

    // Everything gated on access is stale the moment the money settles.
    it('invalidates the list and access once the payment settles', async () => {
        const client = createTestQueryClient();
        const invalidate = jest.spyOn(client, 'invalidateQueries');

        mockedFetch.mockResolvedValue(payment());
        renderWithProviders(<CheckoutHandoffScreen />, { client });

        await waitFor(() =>
            expect(invalidate).toHaveBeenCalledWith({
                queryKey: keys.payments.all,
            }),
        );
        expect(invalidate).toHaveBeenCalledWith({
            queryKey: keys.payments.subscriptions,
        });
    });

    // Not while the answer is still pending, though: that would refetch the
    // list to tell it nothing new, once per poll, for as long as the screen
    // stays open.
    it('invalidates nothing while the answer is still pending', async () => {
        const client = createTestQueryClient();
        const invalidate = jest.spyOn(client, 'invalidateQueries');

        mockedFetch.mockResolvedValue(
            payment({ status: 'PENDING', completedAt: null }),
        );
        renderWithProviders(<CheckoutHandoffScreen />, { client });

        expect(
            await screen.findByText('Czekamy na potwierdzenie'),
        ).toBeTruthy();
        expect(invalidate).not.toHaveBeenCalled();
    });
});
