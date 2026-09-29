import { Alert } from 'react-native';

import { fireEvent, renderWithProviders, screen, waitFor } from '@/test';

import { ReportButton } from './ReportButton';

describe('ReportButton. QA-STORE-005: reporting a review or a chat message', () => {
    it('opens a reason picker naming all four reasons plus a cancel option', () => {
        const alertSpy = jest.spyOn(Alert, 'alert');
        renderWithProviders(<ReportButton onReport={jest.fn()} />);

        fireEvent.press(screen.getByText('Zgłoś'));

        expect(alertSpy).toHaveBeenCalledWith(
            'Zgłoś',
            expect.any(String),
            expect.any(Array),
        );
        const buttons = alertSpy.mock.calls[0]?.[2];
        const labels = buttons?.map((button) => button.text);
        expect(labels).toEqual([
            'Obraźliwa treść',
            'Spam lub reklama',
            'Nękanie',
            'Inny powód',
            'Anuluj',
        ]);
    });

    it('submits the chosen reason and confirms once it is sent', async () => {
        const onReport = jest.fn().mockResolvedValue(undefined);
        const alertSpy = jest.spyOn(Alert, 'alert');
        renderWithProviders(<ReportButton onReport={onReport} />);

        fireEvent.press(screen.getByText('Zgłoś'));
        const buttons = alertSpy.mock.calls[0]?.[2];
        const spam = buttons?.find(
            (button) => button.text === 'Spam lub reklama',
        );
        spam?.onPress?.();

        // React Query's mutationFn is called with a second `mutationFnContext`
        // argument (query-core 5.101, carries the QueryClient); the component
        // ignores it, but the assertion has to allow for it too.
        await waitFor(() =>
            expect(onReport).toHaveBeenCalledWith('SPAM', expect.anything()),
        );
        await waitFor(() =>
            expect(alertSpy).toHaveBeenCalledWith(
                'Zgłoszenie wysłane',
                expect.any(String),
            ),
        );
    });

    it('shows an error alert when the report fails to send', async () => {
        const onReport = jest.fn().mockRejectedValue(new Error('boom'));
        const alertSpy = jest.spyOn(Alert, 'alert');
        renderWithProviders(<ReportButton onReport={onReport} />);

        fireEvent.press(screen.getByText('Zgłoś'));
        const buttons = alertSpy.mock.calls[0]?.[2];
        const offensive = buttons?.find(
            (button) => button.text === 'Obraźliwa treść',
        );
        offensive?.onPress?.();

        await waitFor(() =>
            expect(alertSpy).toHaveBeenCalledWith(
                'Nie udało się wysłać zgłoszenia',
                expect.any(String),
            ),
        );
    });
});
