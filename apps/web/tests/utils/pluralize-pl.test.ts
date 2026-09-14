import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatCountPl, formatDaysPl } from '@/utils/pluralize-pl';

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

describe('formatDaysPl', () => {
    it('uses "dzień" only for 1 and "dni" for every other count', () => {
        assert.equal(formatDaysPl(1), '1 dzień');
        assert.equal(formatDaysPl(2), '2 dni');
        assert.equal(formatDaysPl(5), '5 dni');
        assert.equal(formatDaysPl(0), '0 dni');
        assert.equal(formatDaysPl(12), '12 dni');
        assert.equal(formatDaysPl(22), '22 dni');
    });
});
