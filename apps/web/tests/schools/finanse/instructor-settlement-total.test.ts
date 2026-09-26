import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    describeSettlementTotalAmount,
    type InstructorSettlements,
} from '@/app/(dashboard)/szkoly/[slug]/finanse/lib/schemas/instructor-settlement';
import { formatMoney } from '@/lib/formatters/money';

const settlements = (
    totalAmount: number | null,
    missingRateCount: number,
    showAmounts = true,
): InstructorSettlements => ({
    dateFrom: new Date('2026-09-01'),
    dateTo: new Date('2026-09-26'),
    showAmounts,
    rows: [],
    totalHours: '6.00',
    totalAmount,
    missingRateCount,
});

describe('describeSettlementTotalAmount', () => {
    it('states the amount when every row has a rate', () => {
        assert.deepEqual(describeSettlementTotalAmount(settlements(220, 0)), {
            amount: formatMoney(220),
            note: null,
        });
    });

    it('labels a total that leaves unpriced instructors out as partial', () => {
        assert.deepEqual(describeSettlementTotalAmount(settlements(120, 1)), {
            amount: formatMoney(120),
            note: 'Suma częściowa: 1 instruktor bez ustalonej stawki nie wchodzi do kwoty.',
        });
        assert.deepEqual(
            describeSettlementTotalAmount(settlements(120, 3)).note,
            'Suma częściowa: 3 instruktorów bez ustalonej stawki nie wchodzi do kwoty.',
        );
    });

    it('never shows zero when no rate is agreed', () => {
        assert.deepEqual(describeSettlementTotalAmount(settlements(null, 2)), {
            amount: null,
            note: 'Suma kwot nieznana: żaden instruktor nie ma ustalonej stawki.',
        });
    });

    it('says nothing about money to a reader who sees hours only', () => {
        assert.deepEqual(
            describeSettlementTotalAmount(settlements(null, 0, false)),
            { amount: null, note: null },
        );
    });
});
