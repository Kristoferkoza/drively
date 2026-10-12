'use client';

import {
    authenticatedExamSessionClient,
    type ExamSessionApiClient,
} from '../api/exam-session-client';
import { useExamAnswerSubmission } from './exam-session/use-exam-answer-submission';
import { useExamSessionLifecycle } from './exam-session/use-exam-session-lifecycle';
import { useExamClock } from './use-exam-clock';
import { useNow } from './use-now';

interface UseExamSessionOptions {
    licenseCategoryCode: string;
    accelerated?: boolean;
    /** The attempt a resume link names, tried before the one this browser stored. */
    requestedSessionId?: string | null;
    apiClient?: ExamSessionApiClient;
    storageScope?: string;
}

export const useExamSession = ({
    licenseCategoryCode,
    accelerated = false,
    requestedSessionId = null,
    apiClient = authenticatedExamSessionClient,
    storageScope = 'authenticated',
}: UseExamSessionOptions) => {
    const nowMs = useNow(500);

    const { session, loading, error, setError, applySession, startNewSession } =
        useExamSessionLifecycle({
            licenseCategoryCode,
            accelerated,
            requestedSessionId,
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
