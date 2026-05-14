import {
    BASIC_ANSWER_SECONDS,
    BASIC_READ_SECONDS,
    EXAM_TOTAL_SECONDS,
    SPECIALIST_TOTAL_SECONDS,
} from './mock-exam.constants';
import type { StoredSession } from './mock-exam.session-store';
import type {
    MockExamQuestion,
    MockExamQuestionState,
} from './mock-exam.types';

export function getQuestionTiming(question: MockExamQuestion) {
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
        deadlineAtMs: startedAtMs + timing.totalSeconds * 1000,
    };
}

export function getGlobalDeadlineAtMs(session: StoredSession) {
    return session.startedAtMs + EXAM_TOTAL_SECONDS * 1000;
}

export function getQuestionDeadlineAtMs(
    question: MockExamQuestion,
    startedAtMs: number,
) {
    return startedAtMs + getQuestionTiming(question).totalSeconds * 1000;
}
