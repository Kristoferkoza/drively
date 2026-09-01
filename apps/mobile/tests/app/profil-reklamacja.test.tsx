import {
    createComplaint,
    fetchPayment,
    type Payment,
} from '@/features/payments/api';
import { fireEvent, renderWithProviders, screen, waitFor } from '@/test';

import PaymentComplaintScreen from '../../app/(app)/profil/reklamacja/[uuid]';

/**
 * What the complaint screen must not get wrong.
 *
 * The suite runs on `America/New_York` (`jest.globalSetup.js`), so the date
 * assertions here fail on any formatter that reads the device calendar or
 * reformats the raw ISO string instead of asking for Warsaw wall-clock
 * (L26-MOB-B01). That is the regression the header stat shipped with: it named
 * a day one earlier than the payment row the learner tapped to get here.
 *
 * The rest pins what the rebuild changed about sending: nothing is
 * preselected, so a refund is never filed by inertia, and a blocked button
 * says what is missing instead of only greying out.
 */
jest.mock('expo-router', () => ({
    Stack: { Screen: () => null },
    router: { back: jest.fn() },
    useLocalSearchParams: () => ({ uuid: 'payment-1' }),
}));

jest.mock('@/features/payments/api', () => ({
    createComplaint: jest.fn(),
    fetchPayment: jest.fn(),
}));

const mockedFetch = fetchPayment as jest.MockedFunction<typeof fetchPayment>;
const mockedCreate = createComplaint as jest.MockedFunction<
    typeof createComplaint
>;

const payment = (overrides: Partial<Payment> = {}): Payment => ({
    uuid: 'payment-1',
    productName: 'Kurs teorii',
    sourceLabel: '',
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
    mockedCreate.mockResolvedValue({});
    renderWithProviders(<PaymentComplaintScreen />);
};

describe('payment complaint screen', () => {
    // 22:30 UTC in August is 00:30 the next day in Warsaw, which is the day the
    // payment row prints with `formatDateTime`. Slicing the ISO string names
    // the 20th, and the two screens of one feature then disagree about when
    // money moved.
    it('dates the payment in Warsaw time, not off the raw ISO string', async () => {
        show(payment({ completedAt: '2026-08-20T22:30:00Z' }));

        expect(await screen.findByText('21.08.2026')).toBeTruthy();
        expect(screen.queryByText('20.08.2026')).toBeNull();
    });

    // `createdAt` is when the checkout was opened, not when it was paid, so the
    // most authoritative slot on the screen may not call it a payment date.
    it('labels the date by the field it came from', async () => {
        show(payment({ completedAt: null }));

        expect(await screen.findByText('Rozpoczęto')).toBeTruthy();
        expect(screen.queryByText('Zapłacono')).toBeNull();
    });

    it('names the charge being disputed, refund included', async () => {
        show(payment({ refundedAmount: 5000 }));

        expect(await screen.findByText('Kurs teorii')).toBeTruthy();
        expect(screen.getByText('150,00 zł')).toBeTruthy();
        expect(screen.getByText('50,00 zł')).toBeTruthy();
    });

    it('reserves the stats row while the charge is still loading', async () => {
        show(payment());

        expect(screen.getByLabelText('Wczytuję dane płatności')).toBeTruthy();

        expect(await screen.findByText('Kurs teorii')).toBeTruthy();
        expect(screen.queryByLabelText('Wczytuję dane płatności')).toBeNull();
    });

    it('preselects no kind and names why sending is blocked', async () => {
        show(payment());

        const refund = await screen.findByLabelText('Chcę zwrot');
        expect(refund.props.accessibilityState).toEqual(
            expect.objectContaining({ selected: false }),
        );
        expect(
            screen.getByText('Wybierz, czego dotyczy zgłoszenie.'),
        ).toBeTruthy();

        const send = screen.getByRole('button', { name: 'Wyślij zgłoszenie' });
        expect(send.props.accessibilityState).toEqual(
            expect.objectContaining({ disabled: true }),
        );

        fireEvent.press(send);
        expect(mockedCreate).not.toHaveBeenCalled();
    });

    it('sends the chosen kind with the text trimmed', async () => {
        show(payment());

        fireEvent.press(await screen.findByLabelText('Nie mam dostępu'));
        fireEvent.changeText(screen.getByLabelText('Temat'), '  Brak dostępu ');
        fireEvent.changeText(
            screen.getByLabelText('Opis'),
            '  Nie widzę materiałów  ',
        );
        fireEvent.press(screen.getByText('Wyślij zgłoszenie'));

        await waitFor(() =>
            expect(mockedCreate).toHaveBeenCalledWith('payment-1', {
                complaintType: 'ACCESS_PROBLEM',
                subject: 'Brak dostępu',
                message: 'Nie widzę materiałów',
            }),
        );
    });

    it('blocks a description the serializer would reject, and says why', async () => {
        // The backend requires 20 characters. Mirroring only the subject rule
        // let "nie dziala" through to a 400 the learner could not act on.
        show(payment());

        fireEvent.press(await screen.findByLabelText('Chcę zwrot'));
        fireEvent.changeText(screen.getByLabelText('Temat'), 'Brak zwrotu');
        fireEvent.changeText(screen.getByLabelText('Opis'), 'nie dziala');

        expect(
            screen.getByText('Opisz sprawę w co najmniej 20 znakach.'),
        ).toBeTruthy();

        fireEvent.press(screen.getByText('Wyślij zgłoszenie'));
        expect(mockedCreate).not.toHaveBeenCalled();
    });

    it('withholds the form while a ticket on this payment is open', async () => {
        // A file route is deep-linkable and the backend does not enforce
        // `canComplain`, so a second open ticket could otherwise be filed on
        // one charge and split the school's answer across two threads.
        show(
            payment({
                complaints: [
                    {
                        uuid: 'complaint-open',
                        status: 'IN_REVIEW',
                        subject: 'Zwrot za kurs',
                        resolutionNote: '',
                    },
                ],
            }),
        );

        expect(await screen.findByText(/jest już rozpatrywane/)).toBeTruthy();
        expect(screen.queryByText('Wyślij zgłoszenie')).toBeNull();
    });

    it('shows how the school answered an earlier complaint', async () => {
        show(
            payment({
                complaints: [
                    {
                        uuid: 'complaint-1',
                        status: 'RESOLVED',
                        subject: 'Podwójne obciążenie',
                        resolutionNote: 'Zwrot wykonany 12.08.2026',
                    },
                ],
            }),
        );

        expect(
            await screen.findByText('Rozwiązana · Zwrot wykonany 12.08.2026'),
        ).toBeTruthy();
    });
});
