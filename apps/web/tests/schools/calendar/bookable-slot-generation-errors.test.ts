import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    BOOKABLE_SLOT_GENERATION_STALE_PREVIEW_DESCRIPTION,
    getBookableSlotGenerationCommitErrorDescription,
} from '@/app/(dashboard)/szkoly/[slug]/calendar/lib/bookable-slot-generation-errors';

describe('bookable slot generation error helpers', () => {
    it('adds a refresh-preview hint for stale commit validation errors', () => {
        assert.equal(
            getBookableSlotGenerationCommitErrorDescription([
                'slot_conflicts_with_slot',
            ]),
            BOOKABLE_SLOT_GENERATION_STALE_PREVIEW_DESCRIPTION,
        );
    });

    it('keeps generic permission errors without a refresh-preview hint', () => {
        assert.equal(
            getBookableSlotGenerationCommitErrorDescription(['not_own_slots']),
            undefined,
        );
    });
});
