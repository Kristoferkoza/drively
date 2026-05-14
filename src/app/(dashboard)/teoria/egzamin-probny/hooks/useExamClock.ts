import { useMemo } from 'react';

import type {
    MockExamQuestionPhase,
    MockExamQuestionState,
    MockExamSessionPayload,
} from '@/app/(dashboard)/teoria/lib/mock-exam.types';

interface UseExamClockParams {
    session: MockExamSessionPayload | null;
    nowMs: number;
}

interface ExamClockState {
    currentQuestion: MockExamQuestionState | null;
    currentQuestionId: string | null;
    sessionId: string | null;
    questionRemainingMs: number;
    globalRemainingMs: number;
    phase: MockExamQuestionPhase;
    questionNumber: number;
    phaseRemainingSeconds: number;
    globalRemainingSeconds: number;
    progress: number;
}

export const useExamClock = ({ session, nowMs }: UseExamClockParams) => {
    const currentQuestion = session?.currentQuestion ?? null;
    const currentQuestionId = currentQuestion?.id ?? null;
    const sessionId = session?.sessionId ?? null;

    const questionRemainingMs = currentQuestion
        ? Math.max(0, currentQuestion.deadlineAtMs - nowMs)
        : 0;

    const readRemainingMs = currentQuestion
        ? Math.max(
              0,
              currentQuestion.startedAtMs +
                  currentQuestion.readSeconds * 1000 -
                  nowMs,
          )
        : 0;

    const globalRemainingMs = session
        ? Math.max(0, session.globalDeadlineAtMs - nowMs)
        : 0;

    const phase = useMemo<MockExamQuestionPhase>(() => {
        if (!currentQuestion) {
            return 'expired';
        }

        if (questionRemainingMs <= 0) {
            return 'expired';
        }

        if (
            currentQuestion.readSeconds > 0 &&
            questionRemainingMs > currentQuestion.answerSeconds * 1000
        ) {
            return 'read';
        }

        return 'answer';
    }, [currentQuestion, questionRemainingMs]);

    const phaseRemainingMs =
        phase === 'read' ? readRemainingMs : questionRemainingMs;

    return {
        currentQuestion,
        currentQuestionId,
        sessionId,
        questionRemainingMs,
        globalRemainingMs,
        phase,
        questionNumber: session ? session.currentIndex + 1 : 0,
        phaseRemainingSeconds: Math.ceil(phaseRemainingMs / 1000),
        globalRemainingSeconds: Math.ceil(globalRemainingMs / 1000),
        progress: session
            ? (session.currentIndex / session.totalQuestions) * 100
            : 0,
    } satisfies ExamClockState;
};
