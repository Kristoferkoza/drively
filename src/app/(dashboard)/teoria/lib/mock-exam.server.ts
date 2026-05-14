import 'server-only';

import { randomUUID } from 'crypto';

import { pickMockExamQuestions } from './mock-exam.question-bank';
import { serializeSession } from './mock-exam.serializer';
import { sessionStore, type StoredSession } from './mock-exam.session-store';
import {
    getGlobalDeadlineAtMs,
    getQuestionDeadlineAtMs,
    toQuestionState,
} from './mock-exam.timing';
import type {
    MockExamAnswerKey,
    MockExamQuestion,
    MockExamSessionPayload,
} from './mock-exam.types';

function appendTimedOutAnswer(
    session: StoredSession,
    question: MockExamQuestion,
) {
    session.answers.push({
        questionId: question.id,
        selectedAnswer: null,
        isCorrect: false,
        awardedPoints: 0,
        timedOut: true,
    });
}

function finishSessionIfOutOfQuestions(session: StoredSession) {
    if (session.currentIndex >= session.questions.length) {
        session.status = 'finished';
    }
}

function syncSessionWithNow(session: StoredSession, nowMs = Date.now()) {
    if (session.status !== 'in-progress') {
        return;
    }

    const globalDeadlineAtMs = getGlobalDeadlineAtMs(session);

    while (session.status === 'in-progress') {
        const currentQuestion = session.questions[session.currentIndex];

        if (!currentQuestion) {
            session.status = 'finished';
            return;
        }

        const questionDeadlineAtMs = getQuestionDeadlineAtMs(
            currentQuestion,
            session.currentQuestionStartedAtMs,
        );
        const effectiveDeadlineAtMs = Math.min(
            questionDeadlineAtMs,
            globalDeadlineAtMs,
        );

        if (nowMs < effectiveDeadlineAtMs) {
            return;
        }

        appendTimedOutAnswer(session, currentQuestion);
        session.currentIndex += 1;

        finishSessionIfOutOfQuestions(session);

        if (session.status !== 'in-progress') {
            return;
        }

        if (effectiveDeadlineAtMs >= globalDeadlineAtMs) {
            session.status = 'expired';
            return;
        }

        session.currentQuestionStartedAtMs = effectiveDeadlineAtMs;
    }
}

type SubmitMockExamAnswerResult =
    | { status: 'ok'; session: MockExamSessionPayload }
    | { status: 'not-found' }
    | { status: 'stale-question' }
    | { status: 'invalid-answer' };

export function createMockExamSession(): MockExamSessionPayload {
    const now = Date.now();

    const session: StoredSession = {
        id: randomUUID(),
        status: 'in-progress',
        startedAtMs: now,
        currentIndex: 0,
        currentQuestionStartedAtMs: now,
        questions: pickMockExamQuestions(),
        answers: [],
    };

    sessionStore.set(session.id, session);

    return serializeSession(session);
}

export function getMockExamSession(
    sessionId: string,
): MockExamSessionPayload | null {
    const session = sessionStore.get(sessionId);

    if (!session) {
        return null;
    }

    syncSessionWithNow(session);

    return serializeSession(session);
}

export function submitMockExamAnswer(params: {
    sessionId: string;
    questionId?: string;
    selectedAnswer: MockExamAnswerKey | null;
}): SubmitMockExamAnswerResult {
    const session = sessionStore.get(params.sessionId);

    if (!session) {
        return { status: 'not-found' };
    }

    if (session.status !== 'in-progress') {
        return { status: 'ok', session: serializeSession(session) };
    }

    const currentQuestion = session.questions[session.currentIndex];

    if (!currentQuestion) {
        session.status = 'finished';

        return { status: 'ok', session: serializeSession(session) };
    }

    if (params.questionId && params.questionId !== currentQuestion.id) {
        return { status: 'stale-question' };
    }

    const selectedAnswer = params.selectedAnswer;
    const allowedAnswerKeys = currentQuestion.options.map(
        (option) => option.key,
    );

    if (
        selectedAnswer !== null &&
        !allowedAnswerKeys.includes(selectedAnswer)
    ) {
        return { status: 'invalid-answer' };
    }

    const now = Date.now();
    const questionState = toQuestionState(
        currentQuestion,
        session.currentQuestionStartedAtMs,
    );
    const effectiveDeadlineAtMs = Math.min(
        questionState.deadlineAtMs,
        getGlobalDeadlineAtMs(session),
    );
    const timedOut = now >= effectiveDeadlineAtMs;
    const normalizedSelectedAnswer = timedOut ? null : selectedAnswer;
    const isCorrect =
        !timedOut && normalizedSelectedAnswer === currentQuestion.correctAnswer;
    const awardedPoints = isCorrect ? currentQuestion.points : 0;

    session.answers.push({
        questionId: currentQuestion.id,
        selectedAnswer: normalizedSelectedAnswer,
        isCorrect,
        awardedPoints,
        timedOut,
    });

    session.currentIndex += 1;

    finishSessionIfOutOfQuestions(session);

    if (session.status !== 'in-progress') {
        return { status: 'ok', session: serializeSession(session) };
    }

    session.currentQuestionStartedAtMs = timedOut ? effectiveDeadlineAtMs : now;
    syncSessionWithNow(session, now);

    return { status: 'ok', session: serializeSession(session) };
}
