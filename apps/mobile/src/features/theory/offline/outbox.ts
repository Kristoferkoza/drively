import { ApiError, NetworkError } from '@/lib/api/client';

import { submitQuickReviewAnswer, type AnswerKey } from '../api';
import { uploadOfflineExam, type OfflineExamUploadBody } from './api';
import { gradeOfflineAnswer, type OfflineQuestion } from './catalog';
import {
    readCategoryJson,
    removeCategoryFile,
    writeCategoryJson,
} from './storage';

const OUTBOX_FILE = 'outbox.json';

/**
 * How much unsent work one category may hold.
 *
 * Reached only by someone studying for weeks with no network at all, and the
 * oldest answers are the ones worth least by then. A queue with no ceiling is a
 * disk that fills up quietly.
 */
const MAX_ITEMS = 200;

export type OutboxItem =
    | { kind: 'exam'; body: OfflineExamUploadBody }
    | {
          kind: 'practice';
          clientAnswerId: string;
          sourceQuestionId: string;
          selectedAnswer: AnswerKey;
          answeredAt: string;
      };

export type FlushResult = {
    /** Items the server accepted. */
    sent: number;
    /** Items the server will never accept, dropped so they stop blocking the rest. */
    discarded: number;
    /** Items still waiting, because the network gave out again. */
    pending: number;
};

/** An identifier for one queued item. Unique per user is all it has to be. */
function clientId(prefix: string): string {
    const random = Math.floor(Math.random() * 1e9).toString(36);
    return `${prefix}-${Date.now().toString(36)}-${random}`;
}

export function readOutbox(licenseCategory: string): OutboxItem[] {
    return readCategoryJson<OutboxItem[]>(licenseCategory, OUTBOX_FILE) ?? [];
}

export function pendingCount(licenseCategory: string): number {
    return readOutbox(licenseCategory).length;
}

export function enqueue(licenseCategory: string, item: OutboxItem): void {
    const queued = [...readOutbox(licenseCategory), item];
    if (queued.length <= MAX_ITEMS) {
        write(licenseCategory, queued);
        return;
    }

    // Over the ceiling, a single practice answer goes before a whole exam does.
    // Dropping the oldest entry outright would throw away a twenty-five minute
    // attempt to make room for one tap.
    const excess = queued.length - MAX_ITEMS;
    const droppable = queued
        .map((entry, index) => ({ entry, index }))
        .filter(({ entry }) => entry.kind === 'practice')
        .slice(0, excess)
        .map(({ index }) => index);
    const dropped = new Set(
        droppable.length === excess
            ? droppable
            : queued.slice(0, excess).map((_, index) => index),
    );
    write(
        licenseCategory,
        queued.filter((_, index) => !dropped.has(index)),
    );
}

/**
 * Answer a practice question with no network: grade it here, and remember to
 * tell the server.
 *
 * Grading and queueing belong together. Splitting them is how a screen ends up
 * showing a result it never recorded.
 */
export function recordOfflineAnswer(
    licenseCategory: string,
    question: OfflineQuestion,
    selectedAnswer: AnswerKey,
    now: Date = new Date(),
) {
    const result = gradeOfflineAnswer(question, selectedAnswer, now);
    enqueue(licenseCategory, {
        kind: 'practice',
        clientAnswerId: clientId('answer'),
        sourceQuestionId: question.sourceQuestionId,
        selectedAnswer,
        answeredAt: result.answeredAt,
    });
    return result;
}

/**
 * Send what the phone owes the server, oldest first.
 *
 * Every item carries an identifier the device generated, so sending one twice
 * records it once. That is what makes it safe to keep an item whose response
 * never arrived, which is the failure this queue exists for.
 */
export async function flushOutbox(
    licenseCategory: string,
): Promise<FlushResult> {
    const queued = readOutbox(licenseCategory);
    if (queued.length === 0) {
        return { sent: 0, discarded: 0, pending: 0 };
    }

    let sent = 0;
    let discarded = 0;
    let index = 0;

    for (; index < queued.length; index += 1) {
        try {
            await send(licenseCategory, queued[index]);
            sent += 1;
        } catch (error) {
            if (isWorthRetrying(error)) {
                break;
            }
            // A request the server will never accept must not hold up the ones
            // behind it, so it is dropped rather than retried forever.
            discarded += 1;
        }
    }

    // Re-read rather than write back the list this flush started from: sending
    // takes network time, and an answer given or an exam rescued in the meantime
    // would be erased by a snapshot that never knew about it.
    const settled = new Set(queued.slice(0, index).map(identify));
    const remaining = readOutbox(licenseCategory).filter(
        (item) => !settled.has(identify(item)),
    );
    if (remaining.length === 0) {
        removeCategoryFile(licenseCategory, OUTBOX_FILE);
    } else {
        write(licenseCategory, remaining);
    }

    return { sent, discarded, pending: remaining.length };
}

/** What makes one queued item that item, and not the one queued after it. */
function identify(item: OutboxItem): string {
    return item.kind === 'exam'
        ? `exam:${item.body.clientSessionId}`
        : `practice:${item.clientAnswerId}`;
}

function send(licenseCategory: string, item: OutboxItem): Promise<unknown> {
    if (item.kind === 'exam') {
        return uploadOfflineExam(item.body);
    }
    // All three practice modes record the same answer on the backend, so a
    // replay goes through one of them whichever mode produced it.
    return submitQuickReviewAnswer(
        item.sourceQuestionId,
        item.selectedAnswer,
        licenseCategory,
        { clientAnswerId: item.clientAnswerId, answeredAt: item.answeredAt },
    );
}

/**
 * Whether an item deserves another try later.
 *
 * A lapsed subscription (403) is deliberately retryable: the work is the
 * learner's, and renewing next week should still land it. So is a rate limit
 * (429), which is the server saying "later", not "never". What is dropped is a
 * request whose shape the server rejected, because time will not change that.
 */
function isWorthRetrying(error: unknown): boolean {
    if (error instanceof NetworkError) {
        return true;
    }
    if (!(error instanceof ApiError)) {
        return true;
    }
    return (
        error.status >= 500 ||
        error.status === 401 ||
        error.status === 403 ||
        error.status === 429
    );
}

function write(licenseCategory: string, items: OutboxItem[]): void {
    writeCategoryJson(licenseCategory, OUTBOX_FILE, items);
}
