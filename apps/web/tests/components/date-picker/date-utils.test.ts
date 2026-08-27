import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { buildDatePickerDisabledMatcher } from '@/components/date-picker/date-utils';

describe('buildDatePickerDisabledMatcher (QA-WEB-010)', () => {
    it('returns true when the whole field is disabled, ignoring the date matchers', () => {
        const result = buildDatePickerDisabledMatcher(true, {
            disablePastDates: true,
            disableFutureDates: true,
        });

        assert.equal(result, true);
    });

    it('returns undefined when nothing is disabled', () => {
        const result = buildDatePickerDisabledMatcher(undefined, {});

        assert.equal(result, undefined);
    });

    it('builds a "before today" matcher for disablePastDates', () => {
        const result = buildDatePickerDisabledMatcher(undefined, {
            disablePastDates: true,
        });

        assert.ok(Array.isArray(result));
        assert.equal(result.length, 1);
        assert.deepEqual(Object.keys(result[0] as object), ['before']);
    });

    it('builds an "after now" matcher for disableFutureDates', () => {
        const result = buildDatePickerDisabledMatcher(undefined, {
            disableFutureDates: true,
        });

        assert.ok(Array.isArray(result));
        assert.equal(result.length, 1);
        assert.deepEqual(Object.keys(result[0] as object), ['after']);
    });

    it('composes both matchers when both flags are set', () => {
        const result = buildDatePickerDisabledMatcher(undefined, {
            disablePastDates: true,
            disableFutureDates: true,
        });

        assert.ok(Array.isArray(result));
        assert.equal(result.length, 2);
    });
});
