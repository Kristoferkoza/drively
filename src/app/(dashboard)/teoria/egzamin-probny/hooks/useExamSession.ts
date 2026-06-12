'use client';

import { useExamClock } from './useExamClock';
import { useExamAnswerSubmission } from './exam-session/useExamAnswerSubmission';
import { useExamSessionLifecycle } from './exam-session/useExamSessionLifecycle';
import { useNow } from './useNow';

interface UseExamSessionOptions {
    licenseCategoryCode: string;
}

export const useExamSession = ({
    licenseCategoryCode,
}: UseExamSessionOptions) => {
    const nowMs = useNow(500);

    const {
        session,
        loading,
        error,
        setError,
        applySession,
        startNewSession,
    } = useExamSessionLifecycle({ licenseCategoryCode });

    const {
        currentQuestion,
        currentQuestionId,
        sessionId,
        questionRemainingMs,
        globalRemainingMs,
        phase,
        questionNumber,
        phaseRemainingSeconds,
        globalRemainingSeconds,
        progress,
    } = useExamClock({ session, nowMs });

    const {
        selectedAnswer,
        submitting,
        setSelectedAnswer,
        clearSelectedAnswer,
        submitAnswer,
    } = useExamAnswerSubmission({
        session,
        currentQuestion,
        currentQuestionId,
        sessionId,
        questionRemainingMs,
        globalRemainingMs,
        applySession,
        setError,
    });

    const canAnswer = phase === 'answer' && !submitting;

    return {
        session,
        currentQuestion,
        selectedAnswer,
        loading,
        submitting,
        error,
        phase,
        canAnswer,
        questionNumber,
        phaseRemainingSeconds,
        globalRemainingSeconds,
        progress,
        setSelectedAnswer,
        clearSelectedAnswer,
        startNewSession,
        submitAnswer,
    };
};
