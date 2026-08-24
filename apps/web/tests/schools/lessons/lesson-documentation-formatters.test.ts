import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getPracticeUnitsFieldDescription } from '@/app/(dashboard)/szkoly/[slug]/lekcje/nadchodzace/components/lesson-documentation/lesson-documentation-formatters';

// QA-WEB-012: the "Jednostki praktyczne" hint used to describe a 45-minute
// unit while the backend divides duration by 3600 seconds
// (`calculate_practice_units_from_time_range`,
// apps/backend/apps/schools/services/lessons.py) and the panel renders the
// same quantity elsewhere as a 60-minute hour (`formatPracticeUnits`). An
// instructor who typed the hint's example overstated logged hours by a third.
describe('getPracticeUnitsFieldDescription', () => {
    it('names the same 60-minute unit the rest of the product computes and renders', () => {
        assert.equal(
            getPracticeUnitsFieldDescription(),
            'Np. 1,5 dla 90 minut przy jednostce 60-minutowej.',
        );
    });
});
