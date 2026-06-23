import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { timeHHmmSchema } from '@/lib/time/schemas';
import { normalizeTimeHHmmInput } from '@/lib/time/utils';

describe('time helpers', () => {
    it('normalizes visual spacing around HH:mm values', () => {
        assert.equal(normalizeTimeHHmmInput(' 13 : 00 '), '13:00');
        assert.equal(normalizeTimeHHmmInput('09:30'), '09:30');
    });

    it('parses normalized HH:mm values in shared schemas', () => {
        assert.equal(timeHHmmSchema.parse('13 : 00'), '13:00');
        assert.equal(timeHHmmSchema.parse(' 09:30 '), '09:30');
    });
});
