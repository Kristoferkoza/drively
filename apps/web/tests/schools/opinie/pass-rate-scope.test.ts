import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getPassRateScopeNote,
    practicalExamAttemptListResponseSchema,
} from '@/app/(dashboard)/szkoly/[slug]/opinie/zdawalnosc/lib/schemas';

const payload = (summaryScope: string, breakdownScope: string) => ({
    items: [],
    totalCount: 0,
    summary: {
        passRate: 0,
        totalAttempts: 0,
        countedAttempts: 0,
        passedAttempts: 0,
        failedAttempts: 0,
        scheduledAttempts: 0,
        cancelledAttempts: 0,
        scope: summaryScope,
    },
    breakdown: { scope: breakdownScope, instructors: [], categories: [] },
});

// The notes come from the scope each figure was counted over, not from the page.
describe('pass rate scope notes', () => {
    it('labels the school-wide rate and an own-scope breakdown differently', () => {
        const response = practicalExamAttemptListResponseSchema.parse(
            payload('school', 'own'),
        );

        assert.equal(
            getPassRateScopeNote(response.summary.scope),
            'Liczone dla całej szkoły.',
        );
        assert.equal(
            getPassRateScopeNote(response.breakdown.scope),
            'Liczone dla Twoich kursantów.',
        );
    });

    it('labels a branch-scoped breakdown by the branches', () => {
        const response = practicalExamAttemptListResponseSchema.parse(
            payload('school', 'branches'),
        );

        assert.equal(
            getPassRateScopeNote(response.breakdown.scope),
            'Liczone dla kursantów Twoich oddziałów.',
        );
    });

    it('rejects a scope the screen has no label for', () => {
        assert.equal(
            practicalExamAttemptListResponseSchema.safeParse(
                payload('school', 'region'),
            ).success,
            false,
        );
    });
});
