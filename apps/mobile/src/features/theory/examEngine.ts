import { ApiError } from '@/lib/api/client';

import { type AnswerKey } from './api';
import {
    createExamSession,
    fetchExamSession,
    finishExamSession,
    submitExamAnswer,
    type ExamSession,
} from './examApi';
import {
    clearStoredExamSession,
    getStoredExamSessionId,
    storeExamSessionId,
} from './examStorage';

// The clock, the phases and the force-submit are the same whether an exam runs on
// the server or on the device, so the hook keeps them and asks an engine for the
// four things that differ. `ExamSession` stays the contract between them.
export type ExamEngine = {
    /** A session already under way on this device, or null if there is none. */
    restore: () => Promise<ExamSession | null>;
    start: (accelerated: boolean) => Promise<ExamSession>;
    submit: (
        session: ExamSession,
        answer: AnswerKey | null,
    ) => Promise<ExamSession>;
    finish: (session: ExamSession) => Promise<ExamSession>;
    /** Called once a session stops being in progress. */
    release: (session: ExamSession) => void;
};

export function onlineExamEngine(
    licenseCategory: string,
    requestedSessionId?: string,
): ExamEngine {
    return {
        restore: async () => {
            const stored =
                requestedSessionId ?? getStoredExamSessionId(licenseCategory);
            if (!stored) {
                return null;
            }
            try {
                const session = await fetchExamSession(stored);
                // An attempt opened from a resume link becomes this phone's
                // pointer, so leaving and coming back finds it again.
                if (session.status === 'in-progress') {
                    storeExamSessionId(licenseCategory, session.sessionId);
                }
                return session;
            } catch (error) {
                // Only a session genuinely gone (404) drops its pointer. Attempts
                // are counted by sessions created that day, so a blip that
                // discarded it would strand an exam still live on the server.
                if (error instanceof ApiError && error.status === 404) {
                    if (!requestedSessionId) {
                        clearStoredExamSession(licenseCategory);
                    }
                    return null;
                }
                throw error;
            }
        },
        start: async (accelerated) => {
            const session = await createExamSession(
                licenseCategory,
                accelerated,
            );
            storeExamSessionId(licenseCategory, session.sessionId);
            return session;
        },
        submit: async (session, answer) => {
            const questionId = session.currentQuestion?.id;
            if (!questionId) {
                return session;
            }
            try {
                return await submitExamAnswer(
                    session.sessionId,
                    questionId,
                    answer,
                );
            } catch (error) {
                // Stale question (the server already advanced), resync.
                if (error instanceof ApiError && error.status === 409) {
                    return fetchExamSession(session.sessionId);
                }
                throw error;
            }
        },
        finish: (session) => finishExamSession(session.sessionId),
        release: () => clearStoredExamSession(licenseCategory),
    };
}
