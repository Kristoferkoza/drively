import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { rawManagerialFinanceSchema } from '@/app/(dashboard)/szkoly/[slug]/finanse/lib/schemas/managerial';

const wire = (settlements: unknown) => ({
    refunds: { amount: 0, count: 0 },
    complaints: { total: 0, open: 0, resolved: 0, rejected: 0 },
    revenueByOffer: [],
    economics: {
        enrollmentCount: 0,
        paidEnrollmentCount: 0,
        partlyPaidEnrollmentCount: 0,
        averageEnrollmentValue: null,
        installmentEnrollmentCount: 0,
        installmentShare: null,
    },
    services: {
        extraLessonsAmount: 0,
        extraLessonsCount: 0,
        otherServicesAmount: 0,
        otherServicesCount: 0,
    },
    settlements,
});

// With the marketplace off the backend sends no settlements block, and the panel shows no tiles.
describe('managerial finance settlements', () => {
    it('accepts a null settlements block', () => {
        assert.equal(
            rawManagerialFinanceSchema.parse(wire(null)).settlements,
            null,
        );
    });

    it('keeps the settlement figures when the backend sends them', () => {
        const parsed = rawManagerialFinanceSchema.parse(
            wire({
                inProgressAmount: 1200,
                inProgressCount: 1,
                paidAmount: 3400,
                paidCount: 2,
                lastPaidAt: '2026-09-01T10:00:00Z',
            }),
        );
        assert.equal(parsed.settlements?.paidAmount, 3400);
        assert.ok(parsed.settlements?.lastPaidAt instanceof Date);
    });
});
