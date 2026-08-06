import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { timeHHmmSchema, weeklyAvailabilitySchema } from '@/lib/time/schemas';
import {
    formatDayAvailability,
    isTimeHHmm,
    normalizeTimeHHmmInput,
} from '@/lib/time/utils';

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

describe('isTimeHHmm', () => {
    it('accepts every hour and minute inside the clock', () => {
        for (const accepted of ['00:00', '09:30', '13:00', '23:59']) {
            assert.equal(isTimeHHmm(accepted), true, accepted);
        }
    });

    // The boundaries are the whole job of this function: one hour past the day
    // and one minute past the hour both have to fail, and both are one digit
    // away from a value that must pass.
    it('rejects values one step outside the clock', () => {
        for (const rejected of ['24:00', '23:60', '99:99']) {
            assert.equal(isTimeHHmm(rejected), false, rejected);
        }
    });

    it('rejects anything that is not exactly five characters of HH:mm', () => {
        for (const rejected of [
            '',
            '9:30',
            '09:3',
            '09:300',
            '0930',
            '09-30',
            '09:3a',
            'ab:cd',
            ' 09:30',
        ]) {
            assert.equal(isTimeHHmm(rejected), false, JSON.stringify(rejected));
        }
    });

    // Digits outside ASCII look like digits and must not be treated as any.
    it('rejects non-ASCII digits', () => {
        assert.equal(isTimeHHmm('٠٩:٣٠'), false);
        assert.equal(isTimeHHmm('０９:３０'), false);
    });
});

describe('formatDayAvailability', () => {
    it('joins every range and keeps their order', () => {
        assert.equal(
            formatDayAvailability({
                enabled: true,
                ranges: [
                    { from: '09:00', to: '13:00' },
                    { from: '15:00', to: '18:00' },
                ],
            }),
            '09:00 - 13:00, 15:00 - 18:00',
        );
    });

    it('formats a single range without a separator', () => {
        assert.equal(
            formatDayAvailability({
                enabled: true,
                ranges: [{ from: '08:00', to: '16:00' }],
            }),
            '08:00 - 16:00',
        );
    });

    it('says closed for a disabled day and for an enabled one with no ranges', () => {
        assert.equal(
            formatDayAvailability({ enabled: false, ranges: [] }),
            'Zamknięte',
        );
        assert.equal(
            formatDayAvailability({ enabled: true, ranges: [] }),
            'Zamknięte',
        );
        assert.equal(
            formatDayAvailability({ enabled: false, ranges: [] }, 'Nieczynne'),
            'Nieczynne',
        );
    });
});

// camelcaseKeys runs over raw Django responses before Zod sees them and turns
// MONDAY into monday, so the schema accepts both spellings and settles on the
// uppercase one. Two properties of that normalization carry weight and neither
// was covered before: it must not touch an object that is not a week, and when
// both spellings are present the uppercase one wins.
describe('weeklyAvailabilitySchema normalization', () => {
    const closed = { enabled: false, ranges: [] };
    const open = { enabled: true, ranges: [{ from: '09:00', to: '17:00' }] };
    const lowercaseWeek = {
        monday: open,
        tuesday: closed,
        wednesday: closed,
        thursday: closed,
        friday: closed,
        saturday: closed,
        sunday: closed,
    };

    it('lifts lowercase day keys to the uppercase shape the app uses', () => {
        const parsed = weeklyAvailabilitySchema.parse(lowercaseWeek);
        assert.deepEqual(Object.keys(parsed).sort(), [
            'FRIDAY',
            'MONDAY',
            'SATURDAY',
            'SUNDAY',
            'THURSDAY',
            'TUESDAY',
            'WEDNESDAY',
        ]);
        assert.equal(parsed.MONDAY.enabled, true);
    });

    it('accepts a week that already uses uppercase keys', () => {
        const parsed = weeklyAvailabilitySchema.parse({
            MONDAY: open,
            TUESDAY: closed,
            WEDNESDAY: closed,
            THURSDAY: closed,
            FRIDAY: closed,
            SATURDAY: closed,
            SUNDAY: closed,
        });
        assert.equal(parsed.MONDAY.enabled, true);
    });

    // Both spellings at once is what a half-migrated payload looks like. The
    // uppercase one is the app's own shape, so it has to win; picking the other
    // would silently serve stale data with no error anywhere.
    it('prefers the uppercase key when a day arrives under both spellings', () => {
        const parsed = weeklyAvailabilitySchema.parse({
            ...lowercaseWeek,
            MONDAY: closed,
        });
        assert.equal(parsed.MONDAY.enabled, false);
    });

    // The gate is why an unrelated object survives preprocessing untouched: an
    // object carrying a foreign key is not a week, so it is handed to the strict
    // schema exactly as it arrived and rejected under its own key name.
    it('leaves an object that is not a week alone, so strict mode names the real key', () => {
        const result = weeklyAvailabilitySchema.safeParse({
            ...lowercaseWeek,
            somethingElse: closed,
        });
        assert.equal(result.success, false);
        assert.ok(
            JSON.stringify(result.error?.issues).includes('somethingElse'),
            'the offending key must survive normalization to be reported',
        );
    });

    // A week missing a day must read as missing, not as null. Both are rejected
    // either way, but Zod words them differently and that wording reaches the
    // form, so a helper that answers null for an absent key would change the
    // message under every partial payload without failing a single assertion
    // about full ones.
    it('reports a missing day as missing rather than as null', () => {
        const { sunday: _sunday, ...withoutSunday } = lowercaseWeek;
        const result = weeklyAvailabilitySchema.safeParse(withoutSunday);

        assert.equal(result.success, false);
        const sundayIssue = result.error?.issues.find((issue) =>
            issue.path.includes('SUNDAY'),
        );
        assert.ok(sundayIssue, 'the missing day must be reported by name');
        assert.ok(
            !JSON.stringify(sundayIssue).includes('null'),
            `expected a "required" issue, got ${JSON.stringify(sundayIssue)}`,
        );
    });

    it('passes non-objects straight through to the schema', () => {
        for (const notAWeek of [null, undefined, 'monday', 42, []]) {
            assert.equal(
                weeklyAvailabilitySchema.safeParse(notAWeek).success,
                false,
                JSON.stringify(notAWeek),
            );
        }
    });
});
