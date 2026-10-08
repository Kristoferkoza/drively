import { safeGet } from '@/utils/safe-get';

import type { CourseDocumentState, CourseReadiness } from './schemas';

/** "Spełnione: X z Y" over the items that apply: "nie dotyczy" is not a step left to take. */
export const countReadinessProgress = (items: CourseReadiness['items']) => {
    const applicable = items.filter((item) => item.status !== 'NOT_REQUIRED');

    return {
        done: applicable.filter((item) => item.status === 'COMPLETED').length,
        total: applicable.length,
    };
};

const LEARNER_DOCUMENT_HINT =
    'Dokument przynieś do biura szkoły albo pokaż go przed jazdą. Szkoła sama zmieni jego stan.';

// Which states wait for the learner to bring something, rather than for the office.
const WAITS_FOR_LEARNER: Record<CourseDocumentState, boolean> = {
    MISSING: true,
    DELIVERED: false,
    NEEDS_CORRECTION: true,
    ACCEPTED: false,
};

/** What the learner does about a document the office still needs from them, or null. */
export const getLearnerDocumentHint = (
    state: CourseDocumentState,
): string | null =>
    safeGet(WAITS_FOR_LEARNER, state) ? LEARNER_DOCUMENT_HINT : null;
