import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { recordMyCourseTheoryResultSchema } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import { canRecordTheoryResult } from '@/app/(dashboard)/moje-kursy/lib/utils';

const NOW = new Date('2026-09-22T10:00:00Z');

const exam = (
    fields: Partial<Parameters<typeof canRecordTheoryResult>[0]> = {},
): Parameters<typeof canRecordTheoryResult>[0] => ({
    examKind: 'STATE',
    examType: 'THEORY',
    status: 'SCHEDULED',
    scheduledAt: new Date('2026-09-20T09:00:00Z'),
    ...fields,
});

describe('learner WORD theory result', () => {
    it('is the learner to enter once the WORD theory exam has taken place', () => {
        assert.equal(canRecordTheoryResult(exam(), NOW), true);
        assert.equal(
            canRecordTheoryResult(exam({ scheduledAt: null }), NOW),
            true,
        );
    });

    it('stays correctable after a result was entered', () => {
        assert.equal(
            canRecordTheoryResult(exam({ status: 'FAILED' }), NOW),
            true,
        );
        assert.equal(
            canRecordTheoryResult(exam({ status: 'PASSED' }), NOW),
            true,
        );
    });

    it('is never the learner to enter for the practical, an internal or a future exam', () => {
        assert.equal(
            canRecordTheoryResult(exam({ examType: 'PRACTICAL' }), NOW),
            false,
        );
        assert.equal(
            canRecordTheoryResult(exam({ examKind: 'INTERNAL' }), NOW),
            false,
        );
        assert.equal(
            canRecordTheoryResult(
                exam({ scheduledAt: new Date('2026-09-25T09:00:00Z') }),
                NOW,
            ),
            false,
        );
        assert.equal(
            canRecordTheoryResult(exam({ status: 'CANCELLED' }), NOW),
            false,
        );
    });

    it('accepts only a pass or a fail as the result', () => {
        const base = {
            examUuid: '11111111-1111-4111-8111-111111111111',
            expectedUpdatedAt: '2026-09-20T09:00:00.000Z',
        };
        assert.equal(
            recordMyCourseTheoryResultSchema.safeParse({
                ...base,
                result: 'FAILED',
            }).success,
            true,
        );
        assert.equal(
            recordMyCourseTheoryResultSchema.safeParse({
                ...base,
                result: 'SCHEDULED',
            }).success,
            false,
        );
    });
});
