import { asPromise } from '@/lib/asPromise';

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

// Access ending mid-exam, or a package about to be deleted, leaves answers on
// the device with no screen able to reach them. Finishing the attempt here and
// handing it to the outbox means the work counts once the subscription is back.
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

// The attempt lives in a file rather than in memory because it lasts
// twenty-five minutes: a phone that gets backgrounded, or an app that reloads,
// must not lose answers already given.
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
        restore: () =>
            asPromise(() => {
                const stored = load();
                return stored ? store(stored) : null;
            }),
        start: (accelerated) =>
            asPromise(() =>
                store(drawOfflineExam(catalog, { now: now(), accelerated })),
            ),
        submit: (session, answer) =>
            asPromise(() => {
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
            }),
        finish: (session) =>
            asPromise(() => {
                const stored = load();
                if (!stored) {
                    return session;
                }
                return store(finishOfflineExam(stored, now()));
            }),
        // A finished attempt leaves the exam file for the outbox, which is the only
        // thing between the learner's work and a history that never hears about it.
        // Keeping the file would reopen a finished exam on the next visit.
        release: () => {
            const stored = load();
            if (stored && stored.status !== 'in-progress') {
                enqueue(code, { kind: 'exam', body: toUploadBody(stored) });
            }
            removeCategoryFile(code, EXAM_FILE);
        },
    };
}
