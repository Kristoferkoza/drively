import { ApiError } from '@/lib/api/client';

import {
    createExamSession,
    fetchExamSession,
    finishExamSession,
    submitExamAnswer,
    type AnswerKey,
    type ExamSession,
} from './api';
import {
    clearStoredExamSession,
    getStoredExamSessionId,
    storeExamSessionId,
} from './examStorage';

/**
 * Where an exam is run: on the server, or on the device from a downloaded catalog.
 *
 * The clock, the read/answer phases and the force-submit on a missed deadline are
 * the same either way, so the hook keeps them and asks an engine for the four
 * things that actually differ. `ExamSession` is the server's payload shape and
 * stays the contract between them; the offline engine builds the same object out
 * of the package (see `offline/exam.ts`).
 */
export type ExamEngine = {
    /** A session already under way on this device, or null if there is none. */
    restore: () => Promise<ExamSession | null>;
    start: () => Promise<ExamSession>;
    submit: (
        session: ExamSession,
        answer: AnswerKey | null,
    ) => Promise<ExamSession>;
    finish: (session: ExamSession) => Promise<ExamSession>;
    /** Called once a session stops being in progress. */
    release: (session: ExamSession) => void;
};

export function onlineExamEngine(licenseCategory: string): ExamEngine {
    return {
        restore: async () => {
            const stored = getStoredExamSessionId(licenseCategory);
            if (!stored) {
                return null;
            }
            try {
                return await fetchExamSession(stored);
            } catch (error) {
                // Only a session that is genuinely gone (404) drops its pointer.
                // A transient network/server error must NOT clear it: attempts
                // are counted by sessions created that day, so a blip that
                // discarded the pointer would strand an in-progress exam and
                // show "limit used" while it is still live on the server.
                if (error instanceof ApiError && error.status === 404) {
                    clearStoredExamSession(licenseCategory);
                    return null;
                }
                throw error;
            }
        },
        start: async () => {
            const session = await createExamSession(licenseCategory);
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
