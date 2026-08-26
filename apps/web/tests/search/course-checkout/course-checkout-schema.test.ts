import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { courseCheckoutSchema } from '@/app/(dashboard)/wyszukiwarka/kursy/[uuid]/platnosc/lib/schemas';

/**
 * QA-PRAWO-002. Signing up for a course starts training before the 14-day
 * withdrawal window ends, so u.p.k. art. 15 ust. 3 / art. 21 ust. 2 require an
 * explicit request for that early start - the same request the checkout
 * already collects for driver-zone materials and subscriptions. The schema is
 * the only place that enforces it client-side, so it has its own test rather
 * than relying on the two older consent fields to catch a regression here.
 */
const validInput = {
    acceptedTerms: true,
    acceptedPolicy: true,
    acceptedServiceStart: true,
};

describe('course checkout schema', () => {
    it('accepts the payload when every consent is checked', () => {
        const result = courseCheckoutSchema.safeParse(validInput);

        assert.equal(result.success, true);
    });

    it('rejects the payload when the service-start consent is missing', () => {
        const result = courseCheckoutSchema.safeParse({
            ...validInput,
            acceptedServiceStart: false,
        });

        assert.equal(result.success, false);
    });
});
