import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getCoursePaymentNote,
    getOverdueInstallmentNote,
} from '@/app/(dashboard)/moje-kursy/lib/payment-note';
import { showsCheckoutStatus } from '@/lib/payments/labels';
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

describe('an overdue instalment tells the learner what to do', () => {
    it('points at agreeing the payment with the school', () => {
        const note = getOverdueInstallmentNote({ overdueCount: 1 });

        assert.equal(note?.title, 'Rata po terminie');
        assert.match(note?.description ?? '', /ustalasz ze szkołą/);
    });

    it('says nothing without an overdue instalment', () => {
        assert.equal(getOverdueInstallmentNote({ overdueCount: 0 }), null);
    });
});

describe('the profile hides "Wymaga działania" while online payments are off', () => {
    it('hides only that status, and only with online payments off', () => {
        assert.equal(
            showsCheckoutStatus('REQUIRES_ACTION', {
                onlinePaymentsEnabled: false,
            }),
            false,
        );
        assert.equal(
            showsCheckoutStatus('REQUIRES_ACTION', {
                onlinePaymentsEnabled: true,
            }),
            true,
        );
        assert.equal(
            showsCheckoutStatus('SUCCEEDED', { onlinePaymentsEnabled: false }),
            true,
        );
    });
});
