import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatCountPl } from '@/utils/pluralizePl';

describe('formatCountPl', () => {
    it('formats Polish slot counters with one, few and many forms', () => {
        const forms = {
            one: 'slot',
            few: 'sloty',
            many: 'slotów',
        };

        assert.equal(formatCountPl(1, forms), '1 slot');
        assert.equal(formatCountPl(3, forms), '3 sloty');
        assert.equal(formatCountPl(5, forms), '5 slotów');
        assert.equal(formatCountPl(12, forms), '12 slotów');
        assert.equal(formatCountPl(23, forms), '23 sloty');
    });
});
