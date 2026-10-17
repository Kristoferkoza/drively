import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    OPERATIONS_INBOX_PAGE_SIZE,
    getDaysPastDue,
    isPastDue,
    showsUrgentBadge,
} from '@/app/(dashboard)/szkoly/[slug]/operacje/lib/operations-inbox-params';

const now = new Date('2026-10-08T12:00:00Z');

describe('a dated case in the inbox', () => {
    it('counts the whole days past the deadline', () => {
        assert.equal(getDaysPastDue(new Date('2026-10-05T15:30:00Z'), now), 2);
    });

    it('is not late before its deadline or without one', () => {
        assert.equal(getDaysPastDue(new Date('2026-10-10T15:30:00Z'), now), 0);
        assert.equal(getDaysPastDue(null, now), 0);
    });

    it('is late from the first minute past the deadline the backend sent', () => {
        assert.equal(isPastDue(new Date('2026-10-08T11:59:00Z'), now), true);
        assert.equal(isPastDue(new Date('2026-10-08T12:01:00Z'), now), false);
        assert.equal(isPastDue(null, now), false);
    });

    it('the inbox reads fifty cases a page', () => {
        assert.equal(OPERATIONS_INBOX_PAGE_SIZE, 50);
    });
});

describe('the urgent badge', () => {
    it('is left out under "Po terminie" and "Dzisiaj", which already say it', () => {
        assert.equal(
            showsUrgentBadge({ urgent: true, bucket: 'OVERDUE' }),
            false,
        );
        assert.equal(
            showsUrgentBadge({ urgent: true, bucket: 'TODAY' }),
            false,
        );
    });

    it('marks a case due within a day that sits in a later bucket', () => {
        assert.equal(
            showsUrgentBadge({ urgent: true, bucket: 'THIS_WEEK' }),
            true,
        );
        assert.equal(
            showsUrgentBadge({ urgent: false, bucket: 'THIS_WEEK' }),
            false,
        );
    });
});
