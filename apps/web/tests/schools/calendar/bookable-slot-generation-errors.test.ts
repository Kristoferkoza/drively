import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    BOOKABLE_SLOT_GENERATION_STALE_PREVIEW_DESCRIPTION,
    getBookableSlotGenerationCommitErrorDescription,
} from '@/app/(dashboard)/szkoly/[slug]/calendar/lib/bookable-slot-generation-errors';

describe('bookable slot generation error helpers', () => {
    it('adds a refresh-preview hint for stale commit validation errors', () => {
        assert.equal(
            getBookableSlotGenerationCommitErrorDescription(
                'Jeden z terminów koliduje z już wystawionym wolnym terminem.',
            ),
            BOOKABLE_SLOT_GENERATION_STALE_PREVIEW_DESCRIPTION,
        );
    });

    it('keeps generic permission errors without a refresh-preview hint', () => {
        assert.equal(
            getBookableSlotGenerationCommitErrorDescription(
                'Możesz zarządzać tylko własnymi wolnymi terminami.',
            ),
            undefined,
        );
    });
});
