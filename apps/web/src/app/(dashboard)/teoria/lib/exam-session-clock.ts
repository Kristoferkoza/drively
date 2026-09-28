import type {
    ExamQuestionPhase,
    ExamQuestionState,
} from './exam-session-types';

const SECOND_IN_MS = 1000;

interface GlobalDeadlineSource {
    globalDeadlineAtMs: number;
}

const getReadDeadlineAtMs = (
    question: Pick<ExamQuestionState, 'startedAtMs' | 'readSeconds'>,
): number => question.startedAtMs + question.readSeconds * SECOND_IN_MS;

export const getQuestionTimingLabel = (
    question: Pick<ExamQuestionState, 'readSeconds' | 'answerSeconds'>,
) =>
    question.readSeconds > 0
        ? `${question.readSeconds} s na zapoznanie + ${question.answerSeconds} s na odpowiedź`
        : `${question.answerSeconds} s na przeczytanie i odpowiedź`;

export function getGlobalRemainingMs(
    session: GlobalDeadlineSource,
    nowMs: number,
): number {
    return Math.max(0, session.globalDeadlineAtMs - nowMs);
}

export function getQuestionRemainingMs(
    question: Pick<ExamQuestionState, 'deadlineAtMs'> | null,
    nowMs: number,
): number {
    return question ? Math.max(0, question.deadlineAtMs - nowMs) : 0;
}

const getReadRemainingMs = (
    question: Pick<ExamQuestionState, 'startedAtMs' | 'readSeconds'> | null,
    nowMs: number,
): number =>
    question ? Math.max(0, getReadDeadlineAtMs(question) - nowMs) : 0;

export function getQuestionPhase(
    question: ExamQuestionState | null,
    nowMs: number,
): ExamQuestionPhase {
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
    question: ExamQuestionState | null,
    phase: ExamQuestionPhase,
    nowMs: number,
): number {
    if (phase === 'read') {
        return getReadRemainingMs(question, nowMs);
    }

    return getQuestionRemainingMs(question, nowMs);
}
