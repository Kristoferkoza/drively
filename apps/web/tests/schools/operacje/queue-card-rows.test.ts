import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getQueueCardRows } from '@/app/(dashboard)/szkoly/[slug]/operacje/lib/queue-card-rows';

const learners = ['Iwona', 'Krzysztof', 'Anna', 'Grzegorz', 'Ewa'];

describe('getQueueCardRows', () => {
    it('shows all five learners on the tab, with nothing left over', () => {
        const rows = getQueueCardRows(learners, { totalCount: 5 });

        assert.deepEqual(rows.visibleItems, learners);
        assert.equal(rows.moreCount, 0);
    });

    it('keeps the overview card at four and counts the fifth', () => {
        const rows = getQueueCardRows(learners, { limit: 4, totalCount: 5 });

        assert.equal(rows.visibleItems.length, 4);
        assert.equal(rows.moreCount, 1);
    });

    it('counts what the backend left out of its preview', () => {
        const rows = getQueueCardRows(learners, { totalCount: 9 });

        assert.equal(rows.visibleItems.length, 5);
        assert.equal(rows.moreCount, 4);
    });
});
