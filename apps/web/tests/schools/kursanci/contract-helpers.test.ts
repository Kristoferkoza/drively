import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { summarizeInstallmentSchedule } from '@/app/(dashboard)/szkoly/[slug]/kursanci/[courseuuid]/umowa/contract-helpers';

describe('summarizeInstallmentSchedule', () => {
    // QA-WEB-023: a course priced at 4200 zł with instalments summing to 3700
    // zł used to print both numbers with nothing that named the 500 zł gap.
    it('names a positive difference when the schedule falls short of the price', () => {
        const summary = summarizeInstallmentSchedule(4200, [
            { amount: 1500 },
            { amount: 1500 },
            { amount: 700 },
        ]);

        assert.equal(summary.sum, 3700);
        assert.equal(summary.difference, 500);
        assert.equal(summary.coversPrice, false);
    });

    it('reports a covered price as no difference', () => {
        const summary = summarizeInstallmentSchedule(4200, [
            { amount: 2100 },
            { amount: 2100 },
        ]);

        assert.equal(summary.sum, 4200);
        assert.equal(summary.difference, 0);
        assert.equal(summary.coversPrice, true);
    });

    it('reports a negative difference when the schedule exceeds the price', () => {
        const summary = summarizeInstallmentSchedule(4200, [
            { amount: 2500 },
            { amount: 2500 },
        ]);

        assert.equal(summary.sum, 5000);
        assert.equal(summary.difference, -800);
        assert.equal(summary.coversPrice, false);
    });

    it('treats an empty schedule as summing to zero', () => {
        const summary = summarizeInstallmentSchedule(4200, []);

        assert.equal(summary.sum, 0);
        assert.equal(summary.difference, 4200);
        assert.equal(summary.coversPrice, false);
    });
});
