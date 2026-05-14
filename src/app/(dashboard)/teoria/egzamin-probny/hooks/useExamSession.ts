'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import type {
    MockExamAnswerKey,
    MockExamSessionPayload,
} from '@/app/(dashboard)/teoria/lib/mock-exam.types';

import {
    createMockExamSession,
    getMockExamSession,
    submitMockExamAnswer,
} from '../api/mockExamClient';
import {
    clearActiveMockExamSessionId,
    getActiveMockExamSessionId,
    setActiveMockExamSessionId,
} from '../lib/active-session-storage';
import { useExamClock } from './useExamClock';
import { useNow } from './useNow';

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

    const applySession = useCallback((nextSession: MockExamSessionPayload) => {
        setSession(nextSession);

        if (nextSession.status === 'in-progress') {
            setActiveMockExamSessionId(nextSession.sessionId);
            return;
        }

        clearActiveMockExamSessionId();
    }, []);

    const startNewSession = useCallback(async () => {
        setLoading(true);
        setError(null);
        setSelectedAnswer(null);

        try {
            const nextSession = await createMockExamSession();
            applySession(nextSession);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : 'Wystąpił nieznany błąd.',
            );
        } finally {
            setLoading(false);
        }
    }, [applySession]);

    const restoreOrCreateSession = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const storedSessionId = getActiveMockExamSessionId();

            if (storedSessionId) {
                try {
                    const restoredSession =
                        await getMockExamSession(storedSessionId);

                    applySession(restoredSession);
                    setLoading(false);
                    return;
                } catch {
                    clearActiveMockExamSessionId();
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
    }, [applySession, startNewSession]);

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

            const nextSession = await submitMockExamAnswer({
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
    }, [applySession, currentQuestionId, selectedAnswer, sessionId]);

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
