import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { toCalendarDateValue } from '@/components/date-picker/date-utils';

describe('toCalendarDateValue', () => {
    it('reads an ISO day', () => {
        assert.equal(
            toCalendarDateValue('2026-07-15')?.toString(),
            '2026-07-15',
        );
    });

    // A year halfway typed is still a date to the field; reading it through
    // Date turned 0002 into 1902 and wiped the day and month already typed.
    it('keeps a year that is still being typed', () => {
        assert.equal(toCalendarDateValue('0002-07-15')?.year, 2);
    });

    it('gives nothing for what is not an ISO day', () => {
        assert.equal(toCalendarDateValue(''), null);
        assert.equal(toCalendarDateValue('15.07.2026'), null);
        assert.equal(toCalendarDateValue('2026-02-30'), null);
        assert.equal(toCalendarDateValue(undefined), null);
    });
});
