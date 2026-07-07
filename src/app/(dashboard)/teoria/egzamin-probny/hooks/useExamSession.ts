'use client';

import {
    authenticatedExamSessionClient,
    type ExamSessionApiClient,
} from '../api/examSessionClient';
import { useExamAnswerSubmission } from './exam-session/useExamAnswerSubmission';
import { useExamSessionLifecycle } from './exam-session/useExamSessionLifecycle';
import { useExamClock } from './useExamClock';
import { useNow } from './useNow';

interface UseExamSessionOptions {
    licenseCategoryCode: string;
    apiClient?: ExamSessionApiClient;
    storageScope?: string;
}

export const useExamSession = ({
    licenseCategoryCode,
    apiClient = authenticatedExamSessionClient,
    storageScope = 'authenticated',
}: UseExamSessionOptions) => {
    const nowMs = useNow(500);

    const { session, loading, error, setError, applySession, startNewSession } =
        useExamSessionLifecycle({
            licenseCategoryCode,
            apiClient,
            storageScope,
        });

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
        apiClient,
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
