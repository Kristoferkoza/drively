import {
    getGlobalRemainingMs,
    getPhaseRemainingMs,
    getQuestionPhase,
    getQuestionRemainingMs,
} from '@/app/(dashboard)/teoria/lib/exam-session.clock';
import type {
    ExamQuestionPhase,
    ExamQuestionState,
    ExamSessionPayload,
} from '@/app/(dashboard)/teoria/lib/exam-session.types';

interface UseExamClockParams {
    session: ExamSessionPayload | null;
    nowMs: number;
}

interface ExamClockState {
    currentQuestion: ExamQuestionState | null;
    currentQuestionId: string | null;
    sessionId: string | null;
    questionRemainingMs: number;
    globalRemainingMs: number;
    phase: ExamQuestionPhase;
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
