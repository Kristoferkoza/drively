import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { courseReadinessUpdateSchema } from '@/lib/course-readiness/schemas';
import { getOptionalBooleanValue } from '@/lib/forms/form-data';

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

    it('says nothing about the profile when another school holds it', () => {
        // The form offers no ticks then, and an unticked box would read as
        // "never collected" to the server.
        const {
            pkkDownloaded: _downloaded,
            pkkReturned: _returned,
            ...withoutTicks
        } = payload();
        const parsed = courseReadinessUpdateSchema.safeParse(withoutTicks);

        assert.equal(parsed.success, true);
        assert.equal(Object.hasOwn(parsed.data ?? {}, 'pkkDownloaded'), false);
        assert.equal(Object.hasOwn(parsed.data ?? {}, 'pkkReturned'), false);
    });

    it('reads a box the form did not offer as absent, not as unticked', () => {
        const formData = new FormData();
        formData.set('pkkDownloaded', 'false');

        assert.equal(getOptionalBooleanValue(formData, 'pkkDownloaded'), false);
        assert.equal(
            getOptionalBooleanValue(formData, 'pkkReturned'),
            undefined,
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
