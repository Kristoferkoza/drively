import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { courseReadinessUpdateSchema } from '@/lib/course-readiness/schemas';

/**
 * L26-FRM-03: the completion package listed "Zwrot profilu PKK do starostwa" as
 * an item, and nothing in the product could ever tick it - the two timestamps
 * existed on the model and no write path reached them. A package item that is
 * permanently unsatisfiable is worse than no item: it tells every school their
 * paperwork is incomplete and offers no way to finish it.
 *
 * The form ticks a box and the server writes the date. This pins that shape:
 * the payload carries the ticks and must not carry the dates, because a client
 * that sends a timestamp can backdate the record the starostwo cares about.
 */

const payload = (overrides: Record<string, unknown> = {}) => ({
    pkkNumber: '',
    pkkCompleted: false,
    pkkDownloaded: false,
    pkkReturned: false,
    medicalCertificateCompleted: false,
    guardianConsentCompleted: false,
    psychologicalCertificateCompleted: false,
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
