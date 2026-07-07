import type { Dispatch, SetStateAction } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';

import type {
    ExamAnswerKey,
    ExamQuestionState,
    ExamSessionPayload,
} from '@/app/(dashboard)/teoria/lib/exam-session.types';

import type { ExamSessionApiClient } from '../../api/examSessionClient';

interface SubmitAnswerOptions {
    forceEmptyAnswer?: boolean;
}

interface UseExamAnswerSubmissionOptions {
    session: ExamSessionPayload | null;
    currentQuestion: ExamQuestionState | null;
    currentQuestionId: string | null;
    sessionId: string | null;
    questionRemainingMs: number;
    globalRemainingMs: number;
    apiClient: ExamSessionApiClient;
    applySession: (session: ExamSessionPayload) => void;
    setError: Dispatch<SetStateAction<string | null>>;
}

export const useExamAnswerSubmission = ({
    session,
    currentQuestion,
    currentQuestionId,
    sessionId,
    questionRemainingMs,
    globalRemainingMs,
    apiClient,
    applySession,
    setError,
}: UseExamAnswerSubmissionOptions) => {
    const [selectedAnswer, setSelectedAnswer] = useState<ExamAnswerKey | null>(
        null,
    );
    const [submitting, setSubmitting] = useState(false);

    const submitLockRef = useRef(false);

    const submitAnswer = useCallback(
        async (options?: SubmitAnswerOptions) => {
            if (!sessionId || !currentQuestionId || submitLockRef.current) {
                return;
            }

            submitLockRef.current = true;
            setSubmitting(true);
            setError(null);

            try {
                const answerToSubmit = options?.forceEmptyAnswer
                    ? null
                    : selectedAnswer;

                const nextSession = await apiClient.submitExamAnswer({
                    sessionId,
                    questionId: currentQuestionId,
                    selectedAnswer: answerToSubmit,
                });

                applySession(nextSession);
                setSelectedAnswer(null);
                setError(null);
            } catch (err) {
                setError(
                    err instanceof Error
                        ? err.message
                        : 'Nie udało się zapisać odpowiedzi.',
                );
            } finally {
                setSubmitting(false);
                submitLockRef.current = false;
            }
        },
        [
            apiClient,
            applySession,
            currentQuestionId,
            selectedAnswer,
            sessionId,
            setError,
        ],
    );

    useEffect(() => {
        setSelectedAnswer(null);
    }, [currentQuestionId]);

    useEffect(() => {
        if (!session || session.status !== 'in-progress' || !currentQuestion) {
            return;
        }

        if (questionRemainingMs > 0 && globalRemainingMs > 0) {
            return;
        }

        void submitAnswer({ forceEmptyAnswer: true });
    }, [
        currentQuestion,
        globalRemainingMs,
        questionRemainingMs,
        session,
        submitAnswer,
    ]);

    return {
        selectedAnswer,
        submitting,
        setSelectedAnswer,
        clearSelectedAnswer: () => setSelectedAnswer(null),
        submitAnswer,
    };
};
