import { type ComponentProps } from 'react';
import { router } from 'expo-router';

import { Zap } from 'lucide-react-native';

import {
    fetchLicenseCategories,
    fetchTheoryAccess,
    fetchTheorySummary,
    type AnswerKey,
    type PracticeAnswerResult,
    type PracticeQuestion,
    type TheoryAccess,
} from '@/features/theory/api';
import { ApiError, NetworkError } from '@/lib/api/client';
import { fireEvent, renderWithProviders, screen, waitFor } from '@/test';
import { feedback } from '@/theme/haptics';

import { PracticeScreen } from './PracticeScreen';

// Two behaviours a reader cannot check by looking: the header count is derived from
// the answers actually given, and `shouldDrop` takes a cleared question out of the
// queue without skipping the one behind it. Network, disk and haptics are mocked.
let mockParams: { licenseCategory?: string } = { licenseCategory: 'B' };

jest.mock('expo-router', () => ({
    Stack: { Screen: () => null },
    router: { push: jest.fn() },
    useLocalSearchParams: () => mockParams,
}));

jest.mock('@/features/theory/api', () => ({
    ...jest.requireActual<object>('@/features/theory/api'),
    fetchLicenseCategories: jest.fn(),
    fetchTheoryAccess: jest.fn(),
    fetchTheorySummary: jest.fn(),
}));

// `useOfflineStudy` reads the download state on every render. Nothing is
// downloaded in these runs, so the online path is the one under test.
jest.mock('@/features/theory/offline/storage', () => ({
    readState: jest.fn(() => null),
}));

// No fixture carries media, but QuestionMedia is imported statically and pulls
// in the expo-video native binding, which Jest has no device to bind against.
jest.mock('expo-video', () => ({
    useVideoPlayer: jest.fn(),
    VideoView: 'VideoView',
}));

jest.mock('@/theme/haptics', () => ({ feedback: jest.fn() }));

const mockedCategories = fetchLicenseCategories as jest.MockedFunction<
    typeof fetchLicenseCategories
>;
const mockedAccess = fetchTheoryAccess as jest.MockedFunction<
    typeof fetchTheoryAccess
>;
const mockedSummary = fetchTheorySummary as jest.MockedFunction<
    typeof fetchTheorySummary
>;
const mockedFeedback = feedback as jest.MockedFunction<typeof feedback>;

const fetchQuestions = jest.fn(async (): Promise<PracticeQuestion[]> => []);
const submitAnswer = jest.fn(
    async (
        sourceQuestionId: string,
        answer: AnswerKey,
    ): Promise<PracticeAnswerResult> =>
        answerResult({ sourceQuestionId, selectedAnswer: answer }),
);

const question = (id: string, text: string): PracticeQuestion => ({
    sourceQuestionId: id,
    scope: 'basic',
    points: 1,
    text,
    options: [
        { key: 'YES', label: 'Tak' },
        { key: 'NO', label: 'Nie' },
    ],
    media: null,
    topic: 'Znaki drogowe',
});

function answerResult(
    overrides: Partial<PracticeAnswerResult> = {},
): PracticeAnswerResult {
    return {
        sourceQuestionId: 'q1',
        selectedAnswer: 'YES',
        isCorrect: true,
        correctAnswer: 'YES',
        explanation: null,
        answeredAt: '2026-08-28T10:00:00+02:00',
        resolved: true,
        ...overrides,
    };
}

const theoryAccess = (hasTheoryAccess: boolean): TheoryAccess => ({
    hasTheoryAccess,
    hasPremiumAccess: false,
    freeExamAttemptsPerDay: 1,
    freeExamAttemptsRemainingToday: 1,
    canCreateExamSession: true,
    canUseAcceleratedExam: hasTheoryAccess,
});

const renderScreen = (
    overrides: Partial<ComponentProps<typeof PracticeScreen>> = {},
) =>
    renderWithProviders(
        <PracticeScreen
            title="Szybka powtórka"
            mode="summary"
            queryKeyPart="quick-review"
            fetchQuestions={fetchQuestions}
            submitAnswer={submitAnswer}
            emptyIcon={Zap}
            emptyTitle="Brak pytań"
            emptyDescription="Nie mamy teraz pytań do powtórki. Wróć później."
            {...overrides}
        />,
    );

// One answer in feedback mode: pick, check, then move on from the verdict.
const answerAndAdvance = async (option: string) => {
    fireEvent.press(screen.getByRole('button', { name: option }));
    fireEvent.press(screen.getByRole('button', { name: 'Sprawdź' }));
    fireEvent.press(
        await screen.findByRole('button', {
            name: /Następne pytanie|Zakończ/,
        }),
    );
};

describe('PracticeScreen', () => {
    beforeEach(() => {
        // The global setup clears calls but keeps implementations, so every
        // run states its own starting point.
        mockParams = { licenseCategory: 'B' };
        mockedCategories.mockResolvedValue([
            { code: 'B', name: 'Kategoria B', order: 0 },
        ]);
        mockedAccess.mockResolvedValue(theoryAccess(true));
        fetchQuestions.mockResolvedValue([]);
        submitAnswer.mockResolvedValue(answerResult());
    });

    it('numbers the questions and reviews the whole run when it ends', async () => {
        fetchQuestions.mockResolvedValue([
            question('q1', 'Czy wolno zawracać na moście?'),
            question('q2', 'Czy wolno wyprzedzać na przejściu?'),
        ]);
        submitAnswer.mockImplementation(async (sourceQuestionId, answer) =>
            answerResult({
                sourceQuestionId,
                selectedAnswer: answer,
                isCorrect: sourceQuestionId === 'q1',
                correctAnswer: sourceQuestionId === 'q1' ? 'YES' : 'NO',
            }),
        );

        renderScreen();

        expect(
            await screen.findByText('Czy wolno zawracać na moście?'),
        ).toBeTruthy();
        expect(screen.getByText('1 z 2')).toBeTruthy();

        fireEvent.press(screen.getByRole('button', { name: 'Tak' }));
        fireEvent.press(screen.getByRole('button', { name: 'Dalej' }));

        expect(
            await screen.findByText('Czy wolno wyprzedzać na przejściu?'),
        ).toBeTruthy();
        expect(screen.getByText('2 z 2')).toBeTruthy();

        fireEvent.press(screen.getByRole('button', { name: 'Tak' }));
        fireEvent.press(screen.getByRole('button', { name: 'Zakończ' }));

        // The score counts the verdicts the grader gave, against the answers
        // actually given, and the review names both picks.
        expect(await screen.findByText('Poprawne')).toBeTruthy();
        expect(screen.getByText('1 z 2')).toBeTruthy();
        expect(
            screen.getByText('1. Czy wolno zawracać na moście?'),
        ).toBeTruthy();
        expect(
            screen.getByText('2. Czy wolno wyprzedzać na przejściu?'),
        ).toBeTruthy();
        expect(screen.getAllByText('Twoja odpowiedź: Tak')).toHaveLength(2);
        expect(screen.getByText('Poprawna: Nie')).toBeTruthy();
    });

    it('drops a cleared question from the queue and keeps the rest in order', async () => {
        fetchQuestions.mockResolvedValue([
            question('q1', 'Pytanie pierwsze'),
            question('q2', 'Pytanie drugie'),
            question('q3', 'Pytanie trzecie'),
        ]);
        submitAnswer.mockImplementation(async (sourceQuestionId, answer) =>
            answerResult({
                sourceQuestionId,
                selectedAnswer: answer,
                isCorrect: sourceQuestionId !== 'q2',
                resolved: sourceQuestionId !== 'q2',
            }),
        );

        renderScreen({
            mode: 'feedback',
            shouldDrop: (result) => result.resolved,
        });

        expect(await screen.findByText('Pytanie pierwsze')).toBeTruthy();
        expect(screen.getByText('Pozostało')).toBeTruthy();
        expect(screen.getByText('3')).toBeTruthy();

        // Cleared, so it leaves the queue and the next question slides into
        // its place rather than being skipped with it.
        await answerAndAdvance('Tak');
        expect(await screen.findByText('Pytanie drugie')).toBeTruthy();
        expect(screen.getByText('2')).toBeTruthy();

        // Answered wrong, so it stays in the queue for a later run; this pass
        // still moves on to the last question.
        await answerAndAdvance('Tak');
        expect(await screen.findByText('Pytanie trzecie')).toBeTruthy();
        expect(screen.getByText('1')).toBeTruthy();

        await answerAndAdvance('Tak');

        expect(await screen.findByText('Poprawne')).toBeTruthy();
        expect(screen.getByText('2 z 3')).toBeTruthy();
        expect(submitAnswer).toHaveBeenCalledTimes(3);
        // Feedback mode said all of this at the time, so it does not repeat it.
        expect(screen.queryByText('Twoje odpowiedzi')).toBeNull();
    });

    it('offers the mistakes list after a wrong answer, and only then', async () => {
        fetchQuestions.mockResolvedValue([question('q1', 'Pytanie pierwsze')]);
        submitAnswer.mockResolvedValue(
            answerResult({ isCorrect: false, correctAnswer: 'NO' }),
        );

        renderScreen({ offerMistakes: true });

        fireEvent.press(await screen.findByRole('button', { name: 'Tak' }));
        fireEvent.press(screen.getByRole('button', { name: 'Zakończ' }));
        fireEvent.press(
            await screen.findByRole('button', { name: 'Popraw błędy' }),
        );

        expect(router.push).toHaveBeenCalledWith({
            pathname: '/teoria/bledy',
            params: { licenseCategory: 'B' },
        });
    });

    it('offers no mistakes list after a run with none', async () => {
        fetchQuestions.mockResolvedValue([question('q1', 'Pytanie pierwsze')]);

        renderScreen({ offerMistakes: true });

        fireEvent.press(await screen.findByRole('button', { name: 'Tak' }));
        fireEvent.press(screen.getByRole('button', { name: 'Zakończ' }));

        expect(await screen.findByText('Poprawne')).toBeTruthy();
        expect(
            screen.queryByRole('button', { name: 'Popraw błędy' }),
        ).toBeNull();
    });

    it('counts the mistakes the server held back beyond this batch', async () => {
        fetchQuestions.mockResolvedValue(
            Array.from({ length: 50 }, (_, index) =>
                question(`q${index}`, `Pytanie ${index + 1}`),
            ),
        );
        mockedSummary.mockResolvedValue({
            totalQuestions: 1000,
            answeredQuestions: 200,
            accuracy: 70,
            mistakesCount: 51,
            examAttemptsCount: 0,
            bestExamScore: null,
            lastExamScore: null,
            inProgressExam: null,
        });

        renderScreen({
            mode: 'feedback',
            shouldDrop: (result) => result.resolved,
            queueTotal: (summary) => summary.mistakesCount,
        });

        expect(await screen.findByText('50 z 51')).toBeTruthy();
    });

    it('names the graded options in words, not only in colour', async () => {
        fetchQuestions.mockResolvedValue([question('q1', 'Pytanie pierwsze')]);
        submitAnswer.mockResolvedValue(
            answerResult({
                selectedAnswer: 'YES',
                isCorrect: false,
                correctAnswer: 'NO',
                explanation: 'Znak obowiązuje do najbliższego skrzyżowania.',
                resolved: false,
            }),
        );

        renderScreen({
            mode: 'feedback',
            shouldDrop: (result) => result.resolved,
        });

        fireEvent.press(await screen.findByRole('button', { name: 'Tak' }));
        fireEvent.press(screen.getByRole('button', { name: 'Sprawdź' }));

        expect(await screen.findByText('Błędna odpowiedź')).toBeTruthy();
        expect(screen.getByText('Twoja odpowiedź')).toBeTruthy();
        expect(screen.getByText('Poprawna')).toBeTruthy();
        expect(
            screen.getByText('Znak obowiązuje do najbliższego skrzyżowania.'),
        ).toBeTruthy();
    });

    it('refuses an empty answer in words and in the motor', async () => {
        fetchQuestions.mockResolvedValue([question('q1', 'Pytanie pierwsze')]);

        renderScreen();

        fireEvent.press(await screen.findByRole('button', { name: 'Zakończ' }));

        expect(
            screen.getByText('Wybierz odpowiedź, aby kontynuować.'),
        ).toBeTruthy();
        expect(mockedFeedback).toHaveBeenCalledWith('reject');
        expect(submitAnswer).not.toHaveBeenCalled();
    });

    it("shows the backend's refusal of an answer, not a generic retry line", async () => {
        fetchQuestions.mockResolvedValue([question('q1', 'Pytanie pierwsze')]);
        submitAnswer.mockRejectedValue(
            new ApiError(400, 'Bad Request', {
                detail: 'To pytanie zostało wycofane z bazy.',
            }),
        );

        renderScreen();

        fireEvent.press(await screen.findByRole('button', { name: 'Tak' }));
        fireEvent.press(screen.getByRole('button', { name: 'Zakończ' }));

        expect(
            await screen.findByText('To pytanie zostało wycofane z bazy.'),
        ).toBeTruthy();
        expect(
            screen.queryByText(
                'Nie udało się zapisać odpowiedzi. Spróbuj ponownie.',
            ),
        ).toBeNull();
    });

    it('names the download instead of linking to it when the server is unreachable', async () => {
        mockedAccess.mockRejectedValue(new NetworkError());

        renderScreen();

        expect(await screen.findByText('Brak połączenia')).toBeTruthy();
        expect(
            screen.getByText(
                'Pobierz bazę pytań w „Nauka bez internetu”, żeby uczyć się bez zasięgu.',
            ),
        ).toBeTruthy();
        // That screen fetches a catalog manifest before it can offer anything
        // to download, and this branch exists because the server cannot be
        // reached, so a button to it would fail every time it was offered.
        expect(
            screen.queryByRole('button', { name: 'Nauka bez internetu' }),
        ).toBeNull();
        expect(
            screen.getByRole('button', { name: 'Spróbuj ponownie' }),
        ).toBeTruthy();
        expect(fetchQuestions).not.toHaveBeenCalled();
    });

    it('shows the paywall and re-checks it without asking for questions', async () => {
        mockedAccess.mockResolvedValue(theoryAccess(false));

        renderScreen();

        expect(
            await screen.findByText('Nauka bez limitu wymaga subskrypcji'),
        ).toBeTruthy();
        expect(fetchQuestions).not.toHaveBeenCalled();

        fireEvent.press(
            screen.getByRole('button', { name: 'Sprawdź ponownie' }),
        );

        await waitFor(() => expect(mockedAccess).toHaveBeenCalledTimes(2));
    });

    it('retries the fetch that failed, not the gate that did not', async () => {
        fetchQuestions
            .mockRejectedValueOnce(new Error('unreachable'))
            .mockResolvedValueOnce([question('q1', 'Pytanie pierwsze')]);

        renderScreen();

        expect(
            await screen.findByText('Nie udało się wczytać pytań.'),
        ).toBeTruthy();

        fireEvent.press(
            screen.getByRole('button', { name: 'Spróbuj ponownie' }),
        );

        expect(await screen.findByText('Pytanie pierwsze')).toBeTruthy();
        expect(mockedAccess).toHaveBeenCalledTimes(1);
    });

    it('gives the mode its own empty state', async () => {
        renderScreen();

        expect(await screen.findByText('Brak pytań')).toBeTruthy();
        expect(
            screen.getByText('Nie mamy teraz pytań do powtórki. Wróć później.'),
        ).toBeTruthy();
    });

    it('upper-cases the category before asking, and puts it on the plate', async () => {
        mockParams = { licenseCategory: 'b' };
        fetchQuestions.mockResolvedValue([question('q1', 'Pytanie pierwsze')]);

        renderScreen();

        expect(await screen.findByText('Pytanie pierwsze')).toBeTruthy();
        expect(fetchQuestions).toHaveBeenCalledWith('B');
        expect(screen.getByText('Kategoria B')).toBeTruthy();
        expect(
            screen.getByTestId('plate', { includeHiddenElements: true }),
        ).toBeTruthy();
    });

    it('paints no plate for a category the server has not named', async () => {
        mockParams = { licenseCategory: 'ZZZZ' };

        renderScreen();

        // The empty state waits on access and then on the questions, both of
        // which settle after the category list this plate depends on.
        expect(await screen.findByText('Brak pytań')).toBeTruthy();
        expect(
            screen.queryByTestId('plate', { includeHiddenElements: true }),
        ).toBeNull();
        expect(screen.queryByText('Kategoria ZZZZ')).toBeNull();
    });
});
