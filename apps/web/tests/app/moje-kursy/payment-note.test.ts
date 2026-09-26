import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getCoursePaymentNote } from '@/app/(dashboard)/moje-kursy/lib/payment-note';
import { paymentStatusValues } from '@/lib/status/payments';

describe('getCoursePaymentNote', () => {
    it('tells the learner what a refused payment means and what to do', () => {
        const note = getCoursePaymentNote('FAILED');

        assert.equal(note?.title, 'Płatność nie przeszła');
        assert.match(note?.description ?? '', /nic nie zostało pobrane/);
        assert.match(note?.description ?? '', /Napisz do szkoły/);
    });

    it('stays silent for every other status', () => {
        for (const status of paymentStatusValues) {
            if (status === 'FAILED') continue;
            assert.equal(getCoursePaymentNote(status), null, status);
        }
    });
});
