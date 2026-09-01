import { fetchExamAttempts, type ExamAttempt } from '@/features/theory/api';
import { fireEvent, renderWithProviders, screen } from '@/test';

import ExamHistoryScreen from '../../app/(app)/(tabs)/teoria/historia';

// This screen absorbed ExamAttemptCard, and these pin what the card carried
// plus what the row rebuild has to keep true. Two of them are about facts the
// backend computes per attempt: `pass_score` is stored on the session (an
// offline attempt salvaged after a withdrawn question gets a smaller maximum
// and a proportionally smaller threshold), and `passed` compares the score
// with that threshold independently of `status`, so an attempt can be expired
// and passed at once.
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
    Stack: { Screen: () => null },
    useLocalSearchParams: () => ({ licenseCategory: 'B' }),
    useRouter: () => ({ push: mockPush }),
}));

jest.mock('@/features/theory/api', () => ({
    DEFAULT_LICENSE_CATEGORY: 'B',
    fetchExamAttempts: jest.fn(),
}));

const mockedFetchExamAttempts = fetchExamAttempts as jest.MockedFunction<
    typeof fetchExamAttempts
>;

const attempt = (overrides: Partial<ExamAttempt> = {}): ExamAttempt => ({
    sessionId: 'session-1',
    licenseCategory: 'B',
    status: 'finished',
    startedAt: '2026-08-20T09:00:00+02:00',
    finishedAt: '2026-08-20T09:21:00+02:00',
    durationSeconds: 1260,
    score: 68,
    maxScore: 74,
    passScore: 68,
    passed: true,
    correctAnswers: 30,
    totalAnswers: 32,
    ...overrides,
});

describe('ExamHistoryScreen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('states the threshold, the time and the correct answers on a single attempt', async () => {
        mockedFetchExamAttempts.mockResolvedValue([attempt()]);

        renderWithProviders(<ExamHistoryScreen />);

        expect(
            await screen.findByText(
                'Próg: 68 pkt · Poprawne: 30/32 · Czas: 21:00',
            ),
        ).toBeTruthy();
        expect(screen.getByText('68/74 pkt')).toBeTruthy();
        expect(screen.getByText('20.08.2026, 09:00')).toBeTruthy();
    });

    it('gives every attempt its own threshold, not the newest one', async () => {
        mockedFetchExamAttempts.mockResolvedValue([
            attempt({
                sessionId: 'salvaged-offline',
                score: 66,
                maxScore: 71,
                passScore: 66,
            }),
            attempt({ sessionId: 'standard' }),
        ]);

        renderWithProviders(<ExamHistoryScreen />);

        expect(await screen.findByText(/Próg: 66 pkt/)).toBeTruthy();
        expect(screen.getByText(/Próg: 68 pkt/)).toBeTruthy();
        expect(screen.getByText('66/71 pkt')).toBeTruthy();
        expect(screen.getByText('68/74 pkt')).toBeTruthy();
    });

    it('keeps the verdict on an attempt whose clock ran out', async () => {
        mockedFetchExamAttempts.mockResolvedValue([
            attempt({ status: 'expired', score: 71, passed: true }),
            attempt({ sessionId: 'failed', score: 51, passed: false }),
        ]);

        renderWithProviders(<ExamHistoryScreen />);

        expect(await screen.findByText('zdany · czas minął')).toBeTruthy();
        // The header states what the rows state, and no more.
        expect(screen.getByText('1 z 2')).toBeTruthy();
    });

    it('names a failed attempt in words, not only in colour', async () => {
        mockedFetchExamAttempts.mockResolvedValue([
            attempt({ score: 51, passed: false }),
        ]);

        renderWithProviders(<ExamHistoryScreen />);

        expect(await screen.findByText('niezdany')).toBeTruthy();
        expect(screen.getByText('0 z 1')).toBeTruthy();
    });

    it('offers the exam itself when there is nothing to show yet', async () => {
        mockedFetchExamAttempts.mockResolvedValue([]);

        renderWithProviders(<ExamHistoryScreen />);

        fireEvent.press(await screen.findByText('Rozpocznij egzamin próbny'));

        expect(mockPush).toHaveBeenCalledWith({
            pathname: '/teoria/egzamin',
            params: { licenseCategory: 'B' },
        });
    });

    it('offers a retry when the history fails to load', async () => {
        mockedFetchExamAttempts.mockRejectedValue(new Error('500'));

        renderWithProviders(<ExamHistoryScreen />);

        expect(
            await screen.findByText('Nie udało się wczytać historii.'),
        ).toBeTruthy();
        expect(screen.getByText('Spróbuj ponownie')).toBeTruthy();
    });
});
