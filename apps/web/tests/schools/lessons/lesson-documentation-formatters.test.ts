import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getPracticeUnitsFieldDescription } from '@/app/(dashboard)/szkoly/[slug]/lekcje/nadchodzace/components/lesson-documentation/lesson-documentation-formatters';

// The hint names the 60-minute unit the backend computes (duration / 3600 s) and the
// panel renders, so an example typed from it does not overstate hours.
describe('getPracticeUnitsFieldDescription', () => {
    it('names the same 60-minute unit the rest of the product computes and renders', () => {
        assert.equal(
            getPracticeUnitsFieldDescription(),
            'Np. 1,5 dla 90 minut przy jednostce 60-minutowej.',
        );
    });
});
