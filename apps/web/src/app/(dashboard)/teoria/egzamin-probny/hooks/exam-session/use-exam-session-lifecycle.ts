import { useCallback, useEffect, useRef, useState } from 'react';

import type { ExamSessionPayload } from '@/app/(dashboard)/teoria/lib/exam-session-types';

import type { ExamSessionApiClient } from '../../api/exam-session-client';
import {
    clearActiveExamSessionId,
    getActiveExamSessionId,
    setActiveExamSessionId,
} from '../../lib/active-session-storage';

interface UseExamSessionLifecycleOptions {
    licenseCategoryCode: string;
    accelerated: boolean;
    requestedSessionId: string | null;
    storageScope: string;
    apiClient: ExamSessionApiClient;
}

export const useExamSessionLifecycle = ({
    licenseCategoryCode,
    accelerated,
    requestedSessionId,
    storageScope,
    apiClient,
}: UseExamSessionLifecycleOptions) => {
    const [session, setSession] = useState<ExamSessionPayload | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const bootRef = useRef(false);

    const applySession = useCallback(
        (nextSession: ExamSessionPayload) => {
            setSession(nextSession);

            if (nextSession.status === 'in-progress') {
                setActiveExamSessionId(
                    licenseCategoryCode,
                    nextSession.sessionId,
                    storageScope,
                );
                return;
            }

            clearActiveExamSessionId(licenseCategoryCode, storageScope);
        },
        [licenseCategoryCode, storageScope],
    );

    const startNewSession = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const nextSession = await apiClient.createExamSession(
                licenseCategoryCode,
                accelerated,
            );
            applySession(nextSession);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Nie udało się rozpocząć egzaminu próbnego. Spróbuj ponownie.',
            );
        } finally {
            setLoading(false);
        }
    }, [accelerated, apiClient, applySession, licenseCategoryCode]);

    const restoreOrCreateSession = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const storedSessionId =
                requestedSessionId ??
                getActiveExamSessionId(licenseCategoryCode, storageScope);

            if (storedSessionId) {
                try {
                    const restoredSession =
                        await apiClient.getExamSession(storedSessionId);

                    applySession(restoredSession);
                    setLoading(false);
                    return;
                } catch {
                    clearActiveExamSessionId(licenseCategoryCode, storageScope);
                }
            }

            await startNewSession();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Nie udało się wrócić do rozpoczętego egzaminu próbnego. Spróbuj ponownie.',
            );
            setLoading(false);
        }
    }, [
        apiClient,
        applySession,
        licenseCategoryCode,
        requestedSessionId,
        startNewSession,
        storageScope,
    ]);

    useEffect(() => {
        if (bootRef.current) {
            return;
        }

        bootRef.current = true;
        void restoreOrCreateSession();
    }, [restoreOrCreateSession]);

    return {
        session,
        loading,
        error,
        setError,
        applySession,
        startNewSession,
    };
};
