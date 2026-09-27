import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { courseReadinessUpdateSchema } from '@/lib/course-readiness/schemas';

/**
 * The form ticks the PKK boxes and the server writes the dates, so the payload carries
 * ticks and never timestamps a client could backdate.
 */

const payload = (overrides: Record<string, unknown> = {}) => ({
    pkkDownloaded: false,
    pkkReturned: false,
    theoryCompleted: false,
    theoryPassedInWord: false,
    firstAidCompleted: false,
    internalExamRequired: true,
    internalTheoryExamPassed: false,
    internalPracticalExamPassed: false,
    notes: '',
    ...overrides,
});

describe('PKK profile cycle', () => {
    it('carries the two ticks the office actually answers', () => {
        const parsed = courseReadinessUpdateSchema.safeParse(
            payload({ pkkDownloaded: true, pkkReturned: true }),
        );

        assert.equal(
            parsed.success,
            true,
            JSON.stringify(parsed.error?.issues),
        );
        assert.equal(parsed.data?.pkkDownloaded, true);
        assert.equal(parsed.data?.pkkReturned, true);
    });

    it('refuses a payload that leaves the return unanswered', () => {
        // Not optional: the form always states both, so a missing key means a
        // caller built the payload by hand and would silently clear the date.
        const { pkkReturned: _omitted, ...withoutReturn } = payload();

        assert.equal(
            courseReadinessUpdateSchema.safeParse(withoutReturn).success,
            false,
        );
    });

    it('does not let the client name the moment', () => {
        const parsed = courseReadinessUpdateSchema.safeParse(
            payload({ pkkReturnedAt: '2020-01-01T00:00:00Z' }),
        );

        // Zod strips what the schema does not declare, so a backdated timestamp
        // never reaches the server even if something sends one.
        assert.equal(Object.hasOwn(parsed.data ?? {}, 'pkkReturnedAt'), false);
    });
});
