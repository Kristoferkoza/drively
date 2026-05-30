'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import type {
    ExamAnswerKey,
    ExamSessionPayload,
} from '@/app/(dashboard)/teoria/lib/exam-session.types';

import {
    createExamSession,
    getExamSession,
    submitExamAnswer,
} from '../api/examSessionClient';
import {
    clearActiveExamSessionId,
    getActiveExamSessionId,
    setActiveExamSessionId,
} from '../lib/active-session-storage';
import { useExamClock } from './useExamClock';
import { useNow } from './useNow';

interface SubmitAnswerOptions {
    forceEmptyAnswer?: boolean;
}

interface UseExamSessionOptions {
    licenseCategoryCode: string;
}

export const useExamSession = ({
    licenseCategoryCode,
}: UseExamSessionOptions) => {
    const nowMs = useNow(500);

    const [session, setSession] = useState<ExamSessionPayload | null>(null);
    const [selectedAnswer, setSelectedAnswer] = useState<ExamAnswerKey | null>(
        null,
    );
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const bootRef = useRef(false);
    const submitLockRef = useRef(false);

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

    const canAnswer = phase === 'answer' && !submitting;

    const applySession = useCallback(
        (nextSession: ExamSessionPayload) => {
            setSession(nextSession);

            if (nextSession.status === 'in-progress') {
                setActiveExamSessionId(
                    licenseCategoryCode,
                    nextSession.sessionId,
                );
                return;
            }

            clearActiveExamSessionId(licenseCategoryCode);
        },
        [licenseCategoryCode],
    );

    const startNewSession = useCallback(async () => {
        setLoading(true);
        setError(null);
        setSelectedAnswer(null);

        try {
            const nextSession = await createExamSession(licenseCategoryCode);
            applySession(nextSession);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : 'Wystąpił nieznany błąd.',
            );
        } finally {
            setLoading(false);
        }
    }, [applySession, licenseCategoryCode]);

    const restoreOrCreateSession = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const storedSessionId = getActiveExamSessionId(licenseCategoryCode);

            if (storedSessionId) {
                try {
                    const restoredSession =
                        await getExamSession(storedSessionId);

                    applySession(restoredSession);
                    setLoading(false);
                    return;
                } catch {
                    clearActiveExamSessionId(licenseCategoryCode);
                }
            }

            await startNewSession();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Nie udało się przywrócić sesji.',
            );
            setLoading(false);
        }
    }, [applySession, licenseCategoryCode, startNewSession]);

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

                const nextSession = await submitExamAnswer({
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
        [applySession, currentQuestionId, selectedAnswer, sessionId],
    );

    useEffect(() => {
        if (bootRef.current) {
            return;
        }

        bootRef.current = true;
        void restoreOrCreateSession();
    }, [restoreOrCreateSession]);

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
        clearSelectedAnswer: () => setSelectedAnswer(null),
        startNewSession,
        submitAnswer,
    };
};
