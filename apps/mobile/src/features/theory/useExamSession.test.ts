import { act, waitFor } from '@testing-library/react-native';

import { ApiError } from '@/lib/api/client';
import { renderHookWithProviders } from '@/test';

import { type ExamSession } from './examApi';
import { type ExamEngine } from './examEngine';
import { useExamSession } from './useExamSession';

// Deadlines far ahead of `serverNow`, so no timeout fires while a test runs.
const running = (overrides: Partial<ExamSession> = {}): ExamSession => ({
    sessionId: 'session-1',
    licenseCategory: 'B',
    accelerated: true,
    status: 'in-progress',
    currentIndex: 1,
    totalQuestions: 32,
    startedAt: '2026-08-20T07:00:00.000Z',
    serverNow: '2026-08-20T07:01:00.000Z',
    globalDeadlineAt: '2026-08-20T07:25:00.000Z',
    currentQuestion: {
        id: 'question-2',
        sourceQuestionId: 'source-2',
        scope: 'basic',
        points: 2,
        text: 'Czy wolno wyprzedzać na przejściu dla pieszych?',
        options: [
            { key: 'YES', label: 'Tak' },
            { key: 'NO', label: 'Nie' },
        ],
        media: null,
        startedAt: '2026-08-20T07:01:00.000Z',
        readSeconds: 0,
        answerSeconds: 35,
        deadlineAt: '2026-08-20T07:01:35.000Z',
    },
    answers: [],
    reviewQuestions: null,
    result: null,
    ...overrides,
});

const engineWith = (overrides: Partial<ExamEngine>): ExamEngine => ({
    restore: jest.fn().mockResolvedValue(null),
    start: jest.fn(),
    submit: jest.fn(),
    finish: jest.fn(),
    release: jest.fn(),
    ...overrides,
});

describe('useExamSession', () => {
    it('says an answer did not reach the server, and stops once one does', async () => {
        const engine = engineWith({
            restore: jest.fn().mockResolvedValue(running()),
            submit: jest
                .fn()
                .mockRejectedValueOnce(new TypeError('Network request failed'))
                .mockResolvedValueOnce(running({ currentIndex: 2 })),
        });
        const { result } = renderHookWithProviders(() =>
            useExamSession(engine),
        );
        await waitFor(() => expect(result.current.state).toBe('running'));

        await act(() => result.current.submitAnswer('YES'));
        expect(result.current.error).toMatch(/Nie udało się wysłać odpowiedzi/);

        await act(() => result.current.submitAnswer('YES'));
        expect(result.current.error).toBeNull();
        expect(result.current.session?.currentIndex).toBe(2);
    });

    it('shows the backend refusal when the accelerated mode is no longer allowed', async () => {
        const refusal = new ApiError(403, 'Forbidden', {
            detail: 'Tryb przyspieszony wymaga pełnego dostępu do teorii.',
            codes: 'accelerated_exam_requires_theory_access',
        });
        const engine = engineWith({
            start: jest.fn().mockRejectedValue(refusal),
        });
        const { result } = renderHookWithProviders(() =>
            useExamSession(engine),
        );
        await waitFor(() => expect(result.current.state).toBe('idle'));

        await act(() => result.current.start(true));

        expect(result.current.error).toBe(
            'Tryb przyspieszony wymaga pełnego dostępu do teorii.',
        );
    });
});
