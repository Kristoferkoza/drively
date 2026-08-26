import type { ExamEngine } from '../examEngine';
import type { OfflineCatalog } from './catalog';
import {
    answerOfflineExam,
    drawOfflineExam,
    finishOfflineExam,
    syncOfflineExam,
    toExamSession,
    type OfflineExamSession,
} from './exam';
import {
    readCategoryJson,
    removeCategoryFile,
    writeCategoryJson,
} from './storage';

const EXAM_FILE = 'exam.json';

/**
 * Run a mock exam from the downloaded package.
 *
 * The attempt lives in a file rather than in memory because it lasts
 * twenty-five minutes: a phone that gets backgrounded, or an app that reloads,
 * must not lose answers already given.
 */
export function offlineExamEngine(
    catalog: OfflineCatalog,
    now: () => Date = () => new Date(),
): ExamEngine {
    const code = catalog.licenseCategory;

    const load = () => readCategoryJson<OfflineExamSession>(code, EXAM_FILE);

    // Every path catches the session up with the clock first, exactly as the
    // server does when it serializes a session, then stores what it decided.
    const store = (session: OfflineExamSession) => {
        const stamp = now();
        const synced = syncOfflineExam(session, stamp);
        writeCategoryJson(code, EXAM_FILE, synced);
        return toExamSession(synced, stamp);
    };

    return {
        restore: async () => {
            const stored = load();
            return stored ? store(stored) : null;
        },
        start: async () => store(drawOfflineExam(catalog, { now: now() })),
        submit: async (session, answer) => {
            const stored = load();
            if (!stored) {
                return session;
            }
            return store(
                answerOfflineExam(
                    stored,
                    session.currentQuestion?.id ?? '',
                    answer,
                    now(),
                ),
            );
        },
        finish: async (session) => {
            const stored = load();
            if (!stored) {
                return session;
            }
            return store(finishOfflineExam(stored, now()));
        },
        // The result is already in the screen's hands; keeping the file would
        // reopen a finished exam on the next visit instead of the start screen.
        release: () => removeCategoryFile(code, EXAM_FILE),
    };
}
