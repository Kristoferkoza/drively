import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { instructorRateFormSchema } from '@/app/(dashboard)/szkoly/[slug]/finanse/lib/schemas/instructor-rate';
import {
    getSettlementPeriod,
    matchSettlementPreset,
} from '@/app/(dashboard)/szkoly/[slug]/finanse/lib/settlement-period';

// Midday, so the Warsaw calendar day is the same as the UTC one.
const TODAY = new Date('2026-10-12T12:00:00Z');
const NEW_YEAR = new Date('2027-01-05T12:00:00Z');

describe('the payout period', () => {
    it('runs the current month from its first day to today', () => {
        assert.deepEqual(getSettlementPeriod('current', TODAY), {
            od: '2026-10-01',
            do: '2026-10-12',
        });
    });

    it('runs the previous month from its first to its last day across a year boundary', () => {
        assert.deepEqual(getSettlementPeriod('previous', NEW_YEAR), {
            od: '2026-12-01',
            do: '2026-12-31',
        });
        assert.deepEqual(getSettlementPeriod('previous', TODAY), {
            od: '2026-09-01',
            do: '2026-09-30',
        });
    });

    it('reads no dates as the current month and a custom range as no preset', () => {
        assert.equal(
            matchSettlementPreset({ od: '', do: '' }, TODAY),
            'current',
        );
        assert.equal(
            matchSettlementPreset(
                { od: '2026-09-01', do: '2026-09-30' },
                TODAY,
            ),
            'previous',
        );
        assert.equal(
            matchSettlementPreset(
                { od: '2026-09-05', do: '2026-09-20' },
                TODAY,
            ),
            null,
        );
    });
});

describe('the hourly rate form', () => {
    const parse = (hourlyRate: string) =>
        instructorRateFormSchema.safeParse({
            schoolSlug: 'osk',
            instructorUuid: 'a1',
            hourlyRate,
        }).success;

    it('takes whole złoty, and an empty field clears the rate', () => {
        assert.equal(parse('80'), true);
        assert.equal(parse(''), true);
    });

    it('refuses a negative or fractional rate', () => {
        assert.equal(parse('-5'), false);
        assert.equal(parse('80,50'), false);
        assert.equal(parse('80.5'), false);
    });
});
