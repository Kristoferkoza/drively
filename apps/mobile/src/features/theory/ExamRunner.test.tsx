import { Alert } from 'react-native';

import { fireEvent, render, screen } from '@testing-library/react-native';

import { ExamRunner } from './ExamRunner';
import { type ExamSession } from './api';

// Every fixture below has no media, so QuestionMedia never renders a video,
// but ExamRunner still statically imports it, which pulls in the expo-video
// native binding. Jest has no device to bind it against, so it is stubbed the
// same way jest.setup.ts stubs expo-secure-store.
jest.mock('expo-video', () => ({
    useVideoPlayer: jest.fn(),
    VideoView: 'VideoView',
}));

// QA-MOBILE-025: "Zakończ egzamin" used to end the timed attempt immediately,
// with no confirmation, force-submitting every unanswered question (including
// ones the learner never saw) as wrong. It now confirms first, naming the
// effect, the same convention LessonCloseCard uses for closing a lesson.

const session = (overrides: Partial<ExamSession> = {}): ExamSession => ({
    sessionId: 'session-1',
    licenseCategory: 'B',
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
            { key: 'yes', label: 'Tak' },
            { key: 'no', label: 'Nie' },
        ],
        media: null,
        startedAt: '2026-08-20T07:01:00.000Z',
        readSeconds: 10,
        answerSeconds: 20,
        deadlineAt: '2026-08-20T07:01:30.000Z',
    },
    answers: [],
    reviewQuestions: null,
    result: null,
    ...overrides,
});

const noop = () => {};

describe('ExamRunner', () => {
    it('asks for confirmation before finishing, without ending the exam yet', () => {
        const onFinish = jest.fn();
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(noop);
        render(
            <ExamRunner
                session={session()}
                phase="answer"
                questionRemaining={20}
                globalRemaining={180}
                submitting={false}
                onSubmit={noop}
                onFinish={onFinish}
            />,
        );

        fireEvent.press(
            screen.getByRole('button', { name: 'Zakończ egzamin' }),
        );

        expect(alertSpy).toHaveBeenCalledTimes(1);
        expect(onFinish).not.toHaveBeenCalled();
        alertSpy.mockRestore();
    });

    it('names the remaining question count and that unanswered ones count as wrong', () => {
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(noop);
        render(
            <ExamRunner
                session={session({ currentIndex: 1, totalQuestions: 32 })}
                phase="answer"
                questionRemaining={20}
                globalRemaining={180}
                submitting={false}
                onSubmit={noop}
                onFinish={noop}
            />,
        );

        fireEvent.press(
            screen.getByRole('button', { name: 'Zakończ egzamin' }),
        );

        const [title, message] = alertSpy.mock.calls[0];
        expect(title).toBe('Zakończyć egzamin?');
        expect(message).toContain('31 z 32 pytań');
        expect(message).toContain('policzą się jako błędne');
        alertSpy.mockRestore();
    });

    it('only finishes once the destructive action in the confirmation is pressed', () => {
        const onFinish = jest.fn();
        const alertSpy = jest
            .spyOn(Alert, 'alert')
            .mockImplementation((_title, _message, buttons) => {
                const confirmButton = buttons?.find(
                    (button) => button.style === 'destructive',
                );
                confirmButton?.onPress?.();
            });
        render(
            <ExamRunner
                session={session()}
                phase="answer"
                questionRemaining={20}
                globalRemaining={180}
                submitting={false}
                onSubmit={noop}
                onFinish={onFinish}
            />,
        );

        fireEvent.press(
            screen.getByRole('button', { name: 'Zakończ egzamin' }),
        );

        expect(onFinish).toHaveBeenCalledTimes(1);
        alertSpy.mockRestore();
    });
});
