import { within } from '@testing-library/react-native';

import { renderWithProviders, screen } from '@/test';

import { ChatThread } from './ChatThread';

jest.mock('expo-router', () => ({
    Stack: { Screen: () => null },
}));

const message = (
    uuid: string,
    senderName: string,
    senderRole: 'student' | 'staff',
) => ({
    uuid,
    body: `Treść od ${senderName}`,
    senderName,
    senderRole,
    createdAt: '2026-10-20T10:00:00Z',
});

describe('ChatThread', () => {
    it('signs a message from school staff as the school and leaves a learner message unsigned', () => {
        renderWithProviders(
            <ChatThread
                title="Wiadomości"
                header={{ title: 'Kurs B' }}
                messages={[
                    message('m-1', 'Jan Kowalski', 'student'),
                    message('m-2', 'Anna Nowak', 'staff'),
                ]}
                query={{
                    isLoading: false,
                    isError: false,
                    onRetry: jest.fn(),
                    loadingLabel: 'Wczytuję wiadomości',
                    errorText: 'Nie udało się wczytać wiadomości.',
                }}
                emptyDescription="Brak"
                report={() => null}
            />,
        );

        expect(
            within(screen.getByTestId('chat-message-m-2')).getByText('Szkoła'),
        ).toBeTruthy();
        expect(
            within(screen.getByTestId('chat-message-m-1')).queryByText(
                'Szkoła',
            ),
        ).toBeNull();
    });
});
