import type { ExamEngine } from '../examEngine';
import type { OfflineCatalog } from './catalog';
import {
    answerOfflineExam,
    drawOfflineExam,
    finishOfflineExam,
    syncOfflineExam,
    toExamSession,
    toUploadBody,
    type OfflineExamSession,
} from './exam';
import { enqueue } from './outbox';
import {
    EXAM_FILE,
    readCategoryJson,
    removeCategoryFile,
    writeCategoryJson,
} from './storage';

/**
 * Rescue an exam that was interrupted by something other than the learner.
 *
 * Access ending mid-exam, or a package about to be deleted, leaves answers on
 * the device with no screen able to reach them. Finishing the attempt here and
 * handing it to the outbox means the work counts once the subscription is back,
 * instead of quietly disappearing. Returns whether there was anything to rescue.
 */
export function salvageOfflineExam(
    licenseCategory: string,
    now: Date = new Date(),
): boolean {
    const stored = readCategoryJson<OfflineExamSession>(
        licenseCategory,
        EXAM_FILE,
    );
    if (!stored) {
        return false;
    }

    const finished = finishOfflineExam(syncOfflineExam(stored, now), now);
    enqueue(licenseCategory, { kind: 'exam', body: toUploadBody(finished) });
    removeCategoryFile(licenseCategory, EXAM_FILE);
    return true;
}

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
        // A finished attempt leaves the exam file for the outbox, which is the
        // only thing standing between the learner's work and the history that
        // never hears about it. Keeping the file instead would reopen a finished
        // exam on the next visit rather than showing the start screen.
        release: () => {
            const stored = load();
            if (stored && stored.status !== 'in-progress') {
                enqueue(code, { kind: 'exam', body: toUploadBody(stored) });
            }
            removeCategoryFile(code, EXAM_FILE);
        },
    };
}
