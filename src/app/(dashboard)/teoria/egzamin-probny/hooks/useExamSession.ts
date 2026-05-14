'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type {
    MockExamAnswerKey,
    MockExamQuestionPhase,
    MockExamSessionPayload,
} from '@/app/(dashboard)/teoria/lib/mock-exam.types';

import { useNow } from './useNow';

const ACTIVE_SESSION_STORAGE_KEY = 'active-mock-exam-session-id';

interface SubmitAnswerOptions {
    forceEmptyAnswer?: boolean;
}

export const useExamSession = () => {
    const nowMs = useNow(100);

    const [session, setSession] = useState<MockExamSessionPayload | null>(null);
    const [selectedAnswer, setSelectedAnswer] =
        useState<MockExamAnswerKey | null>(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const bootRef = useRef(false);
    const submitLockRef = useRef(false);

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

    const canAnswer = phase === 'answer' && !submitting;

    const startNewSession = useCallback(async () => {
        setLoading(true);
        setError(null);
        setSelectedAnswer(null);

        try {
            const response = await fetch('/api/theory/mock-exam/session', {
                method: 'POST',
            });

            if (!response.ok) {
                throw new Error('Nie udało się utworzyć sesji.');
            }

            const nextSession =
                (await response.json()) as MockExamSessionPayload;

            setSession(nextSession);
            window.localStorage.setItem(
                ACTIVE_SESSION_STORAGE_KEY,
                nextSession.sessionId,
            );
        } catch (err) {
            setError(
                err instanceof Error ? err.message : 'Wystąpił nieznany błąd.',
            );
        } finally {
            setLoading(false);
        }
    }, []);

    const restoreOrCreateSession = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const storedSessionId = window.localStorage.getItem(
                ACTIVE_SESSION_STORAGE_KEY,
            );

            if (storedSessionId) {
                const restoreResponse = await fetch(
                    `/api/theory/mock-exam/session/${storedSessionId}`,
                );

                if (restoreResponse.ok) {
                    const restoredSession =
                        (await restoreResponse.json()) as MockExamSessionPayload;

                    setSession(restoredSession);

                    if (restoredSession.status !== 'in-progress') {
                        window.localStorage.removeItem(
                            ACTIVE_SESSION_STORAGE_KEY,
                        );
                    }

                    setLoading(false);
                    return;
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
    }, [startNewSession]);

    const submitAnswer = useCallback(async (options?: SubmitAnswerOptions) => {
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

            const response = await fetch(
                `/api/theory/mock-exam/session/${sessionId}/answer`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        questionId: currentQuestionId,
                        selectedAnswer: answerToSubmit,
                    }),
                },
            );

            if (!response.ok) {
                throw new Error('Nie udało się zapisać odpowiedzi.');
            }

            const nextSession =
                (await response.json()) as MockExamSessionPayload;

            setSession(nextSession);
            setSelectedAnswer(null);
            setError(null);

            if (nextSession.status !== 'in-progress') {
                window.localStorage.removeItem(ACTIVE_SESSION_STORAGE_KEY);
            }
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
    }, [currentQuestionId, selectedAnswer, sessionId]);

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

    const questionNumber = session ? session.currentIndex + 1 : 0;
    const phaseRemainingMs =
        phase === 'read' ? readRemainingMs : questionRemainingMs;
    const questionRemainingSeconds = Math.ceil(questionRemainingMs / 1000);
    const phaseRemainingSeconds = Math.ceil(phaseRemainingMs / 1000);
    const globalRemainingSeconds = Math.ceil(globalRemainingMs / 1000);
    const progress = session
        ? (session.currentIndex / session.totalQuestions) * 100
        : 0;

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
        questionRemainingSeconds,
        phaseRemainingSeconds,
        globalRemainingSeconds,
        progress,
        setSelectedAnswer,
        clearSelectedAnswer: () => setSelectedAnswer(null),
        startNewSession,
        submitAnswer,
    };
};
