import {
    getGlobalRemainingMs,
    getPhaseRemainingMs,
    getQuestionPhase,
    getQuestionRemainingMs,
} from '@/app/(dashboard)/teoria/lib/mock-exam.clock';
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

    const questionRemainingMs = getQuestionRemainingMs(currentQuestion, nowMs);
    const globalRemainingMs = session
        ? getGlobalRemainingMs(session, nowMs)
        : 0;
    const phase = getQuestionPhase(currentQuestion, nowMs);
    const phaseRemainingMs = getPhaseRemainingMs(
        currentQuestion,
        phase,
        nowMs,
    );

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
