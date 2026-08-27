import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getCombinedTheoryProgress } from '@/app/(dashboard)/moje-kursy/lib/utils';

describe('getCombinedTheoryProgress', () => {
    // QA-WEB-086: first aid is a legal subset of the theory total (§ 9 ust. 1
    // pkt 1), so the course card shows one "Teoria" bar covering both instead
    // of a third, sibling block that would double-count the same hours.
    it('sums theory and first aid done/required into a single progress part', () => {
        const combined = getCombinedTheoryProgress(
            { done: 10, required: 26 },
            { done: 4, required: 4 },
        );

        assert.deepEqual(combined, { done: 14, required: 30 });
    });

    it('reads as fully done once both parts are fully done', () => {
        const combined = getCombinedTheoryProgress(
            { done: 26, required: 26 },
            { done: 4, required: 4 },
        );

        assert.deepEqual(combined, { done: 30, required: 30 });
    });

    it('carries a zero first aid requirement without inflating the total', () => {
        // Cat. C/D: first aid is recognised from cat. B, so this enrollment
        // requires none of its own (§ 5 ust. 4).
        const combined = getCombinedTheoryProgress(
            { done: 12, required: 20 },
            { done: 0, required: 0 },
        );

        assert.deepEqual(combined, { done: 12, required: 20 });
    });
});
