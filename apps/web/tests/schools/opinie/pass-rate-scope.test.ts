import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getPassRatePeriodNote,
    getPassRateScopeNote,
    practicalExamAttemptListResponseSchema,
} from '@/app/(dashboard)/szkoly/[slug]/opinie/zdawalnosc/lib/schemas';
import { formatPassRate } from '@/lib/formatters/number';

const payload = (summaryScope: string, breakdownScope: string) => ({
    items: [],
    totalCount: 0,
    summary: {
        passRate: null,
        totalAttempts: 0,
        countedAttempts: 0,
        passedAttempts: 0,
        failedAttempts: 0,
        scheduledAttempts: 0,
        cancelledAttempts: 0,
        scope: summaryScope,
    },
    breakdown: { scope: breakdownScope, instructors: [], categories: [] },
    windowDays: 365,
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

    it('says "za mało wyników" for a withheld rate and names the period', () => {
        const response = practicalExamAttemptListResponseSchema.parse(
            payload('school', 'school'),
        );

        assert.equal(
            formatPassRate(response.summary.passRate),
            'za mało wyników',
        );
        assert.equal(
            getPassRatePeriodNote(response.windowDays),
            'Podejścia z ostatnich 365 dni.',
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
