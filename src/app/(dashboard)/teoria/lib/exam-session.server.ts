import 'server-only';

import { randomUUID } from 'crypto';

import { pickExamQuestions } from './exam-session.question-bank';
import { serializeSession } from './exam-session.serializer';
import { sessionStore, type StoredSession } from './exam-session.store';
import {
    getEffectiveQuestionDeadlineAtMs,
    getGlobalDeadlineAtMs,
} from './exam-session.clock';
import type {
    ExamAnswerKey,
    ExamQuestion,
    ExamSessionPayload,
} from './exam-session.types';

function appendTimedOutAnswer(
    session: StoredSession,
    question: ExamQuestion,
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

        const effectiveDeadlineAtMs = getEffectiveQuestionDeadlineAtMs({
            question: currentQuestion,
            questionStartedAtMs: session.currentQuestionStartedAtMs,
            globalDeadlineAtMs,
        });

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

type SubmitExamAnswerResult =
    | { status: 'ok'; session: ExamSessionPayload }
    | { status: 'not-found' }
    | { status: 'stale-question' }
    | { status: 'invalid-answer' };

export function createExamSession(): ExamSessionPayload {
    const now = Date.now();

    const session: StoredSession = {
        id: randomUUID(),
        status: 'in-progress',
        startedAtMs: now,
        currentIndex: 0,
        currentQuestionStartedAtMs: now,
        questions: pickExamQuestions(),
        answers: [],
    };

    sessionStore.set(session.id, session);

    return serializeSession(session);
}

export function getExamSession(
    sessionId: string,
): ExamSessionPayload | null {
    const session = sessionStore.get(sessionId);

    if (!session) {
        return null;
    }

    syncSessionWithNow(session);

    return serializeSession(session);
}

export function submitExamAnswer(params: {
    sessionId: string;
    questionId?: string;
    selectedAnswer: ExamAnswerKey | null;
}): SubmitExamAnswerResult {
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
    const effectiveDeadlineAtMs = getEffectiveQuestionDeadlineAtMs({
        question: currentQuestion,
        questionStartedAtMs: session.currentQuestionStartedAtMs,
        globalDeadlineAtMs: getGlobalDeadlineAtMs(session),
    });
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
