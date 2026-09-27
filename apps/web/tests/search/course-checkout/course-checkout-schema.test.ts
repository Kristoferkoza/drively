import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { courseCheckoutSchema } from '@/app/(dashboard)/wyszukiwarka/kursy/[uuid]/platnosc/lib/schemas';

/**
 * A course starts before the 14-day withdrawal window ends, so the schema requires the
 * explicit early-start request (u.p.k. art. 15 ust. 3, art. 21 ust. 2).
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
