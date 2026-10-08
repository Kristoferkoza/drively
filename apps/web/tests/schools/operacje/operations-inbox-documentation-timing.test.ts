import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    OPERATIONS_INBOX_PAGE_SIZE,
    getDocumentationCaseTiming,
} from '@/app/(dashboard)/szkoly/[slug]/operacje/lib/operations-inbox-params';

const now = new Date('2026-10-08T12:00:00Z');

describe('a documentation case in the inbox', () => {
    it('names the lesson day and the whole days past the deadline', () => {
        const timing = getDocumentationCaseTiming(
            {
                stateSince: new Date('2026-10-02T15:30:00Z'),
                dueAt: new Date('2026-10-05T15:30:00Z'),
            },
            now,
        );

        assert.equal(
            timing.lessonDay?.toISOString(),
            '2026-10-02T15:30:00.000Z',
        );
        assert.equal(timing.daysLate, 2);
    });

    it('is not late before its deadline', () => {
        const timing = getDocumentationCaseTiming(
            {
                stateSince: new Date('2026-10-07T15:30:00Z'),
                dueAt: new Date('2026-10-10T15:30:00Z'),
            },
            now,
        );

        assert.equal(timing.daysLate, 0);
    });

    it('the inbox reads fifty cases a page', () => {
        assert.equal(OPERATIONS_INBOX_PAGE_SIZE, 50);
    });
});
