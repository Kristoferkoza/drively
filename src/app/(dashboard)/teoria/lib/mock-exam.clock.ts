import {
    BASIC_ANSWER_SECONDS,
    BASIC_READ_SECONDS,
    EXAM_TOTAL_SECONDS,
    SPECIALIST_TOTAL_SECONDS,
} from './mock-exam.constants';
import type {
    MockExamQuestion,
    MockExamQuestionPhase,
    MockExamQuestionState,
} from './mock-exam.types';

const SECOND_IN_MS = 1000;

export interface MockExamQuestionTiming {
    readSeconds: number;
    answerSeconds: number;
    totalSeconds: number;
}

interface ExamStartedAtSource {
    startedAtMs: number;
}

interface GlobalDeadlineSource {
    globalDeadlineAtMs: number;
}

export function getQuestionTiming(
    question: Pick<MockExamQuestion, 'scope'>,
): MockExamQuestionTiming {
    if (question.scope === 'basic') {
        return {
            readSeconds: BASIC_READ_SECONDS,
            answerSeconds: BASIC_ANSWER_SECONDS,
            totalSeconds: BASIC_READ_SECONDS + BASIC_ANSWER_SECONDS,
        };
    }

    return {
        readSeconds: 0,
        answerSeconds: SPECIALIST_TOTAL_SECONDS,
        totalSeconds: SPECIALIST_TOTAL_SECONDS,
    };
}

export function getQuestionDeadlineAtMs(
    question: Pick<MockExamQuestion, 'scope'>,
    startedAtMs: number,
): number {
    return startedAtMs + getQuestionTiming(question).totalSeconds * SECOND_IN_MS;
}

export function getReadDeadlineAtMs(
    question: Pick<MockExamQuestionState, 'startedAtMs' | 'readSeconds'>,
): number {
    return question.startedAtMs + question.readSeconds * SECOND_IN_MS;
}

export function getGlobalDeadlineAtMs(session: ExamStartedAtSource): number {
    return session.startedAtMs + EXAM_TOTAL_SECONDS * SECOND_IN_MS;
}

export function getGlobalRemainingMs(
    session: GlobalDeadlineSource,
    nowMs: number,
): number {
    return Math.max(0, session.globalDeadlineAtMs - nowMs);
}

export function getQuestionRemainingMs(
    question: Pick<MockExamQuestionState, 'deadlineAtMs'> | null,
    nowMs: number,
): number {
    return question ? Math.max(0, question.deadlineAtMs - nowMs) : 0;
}

export function getReadRemainingMs(
    question: Pick<MockExamQuestionState, 'startedAtMs' | 'readSeconds'> | null,
    nowMs: number,
): number {
    return question ? Math.max(0, getReadDeadlineAtMs(question) - nowMs) : 0;
}

export function getQuestionPhase(
    question: MockExamQuestionState | null,
    nowMs: number,
): MockExamQuestionPhase {
    if (!question) {
        return 'expired';
    }

    if (getQuestionRemainingMs(question, nowMs) <= 0) {
        return 'expired';
    }

    if (question.readSeconds > 0 && nowMs < getReadDeadlineAtMs(question)) {
        return 'read';
    }

    return 'answer';
}

export function getPhaseRemainingMs(
    question: MockExamQuestionState | null,
    phase: MockExamQuestionPhase,
    nowMs: number,
): number {
    if (phase === 'read') {
        return getReadRemainingMs(question, nowMs);
    }

    return getQuestionRemainingMs(question, nowMs);
}

export function getEffectiveQuestionDeadlineAtMs(params: {
    question: Pick<MockExamQuestion, 'scope'>;
    questionStartedAtMs: number;
    globalDeadlineAtMs: number;
}): number {
    return Math.min(
        getQuestionDeadlineAtMs(params.question, params.questionStartedAtMs),
        params.globalDeadlineAtMs,
    );
}

export function toQuestionState(
    question: MockExamQuestion,
    startedAtMs: number,
): MockExamQuestionState {
    const timing = getQuestionTiming(question);

    return {
        ...question,
        startedAtMs,
        readSeconds: timing.readSeconds,
        answerSeconds: timing.answerSeconds,
        deadlineAtMs: startedAtMs + timing.totalSeconds * SECOND_IN_MS,
    };
}
