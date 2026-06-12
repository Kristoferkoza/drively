import { useCallback, useEffect, useRef, useState } from 'react';

import type {
    ExamSessionPayload,
} from '@/app/(dashboard)/teoria/lib/exam-session.types';

import {
    createExamSession,
    getExamSession,
} from '../../api/examSessionClient';
import {
    clearActiveExamSessionId,
    getActiveExamSessionId,
    setActiveExamSessionId,
} from '../../lib/active-session-storage';

interface UseExamSessionLifecycleOptions {
    licenseCategoryCode: string;
}

export const useExamSessionLifecycle = ({
    licenseCategoryCode,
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
