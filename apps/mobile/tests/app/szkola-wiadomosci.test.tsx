import { type ReactNode } from 'react';

import { within } from '@testing-library/react-native';

import {
    fetchSchoolConversation,
    markConversationRead,
    type ChatMessage,
} from '@/features/schoolChat/api';
import { renderWithProviders, screen } from '@/test';

import SchoolConversationScreen from '../../app/(app)/szkola/wiadomosci/[uuid]';

jest.mock('expo-router', () => ({
    Stack: { Screen: () => null },
    useLocalSearchParams: () => ({ uuid: 'enrollment-1' }),
}));

// The gate has its own suite; this one is about the thread behind it.
jest.mock('@/features/memberships/SchoolGate', () => ({
    SchoolGate: ({ children }: { children: ReactNode }) => <>{children}</>,
    useSchoolAccess: () => ({
        activeSchool: { uuid: 'school-1', schoolName: 'OSK Podgórze' },
        schoolUuid: 'school-1',
        allowed: true,
        status: 'ready',
        refetch: jest.fn(),
    }),
}));

jest.mock('@/features/schoolChat/api', () => ({
    fetchSchoolConversation: jest.fn(),
    markConversationRead: jest.fn(),
    sendSchoolMessage: jest.fn(),
}));

const message = (
    uuid: string,
    senderRole: ChatMessage['senderRole'],
    createdAt: string,
): ChatMessage => ({
    uuid,
    body: `Treść ${uuid}`,
    senderName: senderRole === 'staff' ? 'Marta Manager' : 'Anna Kowalska',
    senderRole,
    createdAt,
});

describe('SchoolConversationScreen', () => {
    it('offers a report on what the learner wrote, never on its own staff', async () => {
        jest.mocked(fetchSchoolConversation).mockResolvedValue({
            messages: [
                message('m1', 'student', '2026-09-29T10:00:00+02:00'),
                message('m2', 'staff', '2026-09-29T10:05:00+02:00'),
            ],
            studentName: 'Anna Kowalska',
            category: 'B',
        });
        jest.mocked(markConversationRead).mockResolvedValue(undefined);

        renderWithProviders(<SchoolConversationScreen />);

        const learnerTurn = await screen.findByTestId('chat-message-m1');
        expect(within(learnerTurn).getByLabelText('Zgłoś')).toBeTruthy();
        expect(
            within(screen.getByTestId('chat-message-m2')).queryByLabelText(
                'Zgłoś',
            ),
        ).toBeNull();
        expect(screen.getByLabelText('Treść wiadomości')).toBeTruthy();
    });
});
