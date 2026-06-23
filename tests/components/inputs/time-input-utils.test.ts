import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    changeTimeByMinutes,
    formatTimeForDisplay,
    getSafeMinuteStep,
    parseKeyboardTime,
} from '@/components/inputs/time-input-utils';

describe('time input helpers', () => {
    it('keeps displayed values in submit-safe HH:mm format', () => {
        assert.equal(formatTimeForDisplay('13:00'), '13:00');
        assert.equal(formatTimeForDisplay('7:30'), '07:30');
        assert.equal(formatTimeForDisplay(''), '');
    });

    it('accepts manual values with visual spaces but normalizes them for state', () => {
        assert.equal(parseKeyboardTime('13 : 00'), '13:00');
        assert.equal(parseKeyboardTime('1330'), '13:30');
    });

    it('uses 15-minute stepping by default', () => {
        assert.equal(getSafeMinuteStep(undefined), 15);
        assert.equal(
            changeTimeByMinutes({
                value: '13:00',
                deltaMinutes: getSafeMinuteStep(undefined),
                minMinutes: null,
                maxMinutes: null,
            }),
            '13:15',
        );
    });
});
