import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
    changeTimeByMinutes,
    describeUnreadTime,
    formatTimeForDisplay,
    getSafeMinuteStep,
    getTypedTimeDraft,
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

    it('reads a time the way a person types it', () => {
        assert.equal(parseKeyboardTime('9:15'), '09:15');
        assert.equal(parseKeyboardTime('0915'), '09:15');
        assert.equal(parseKeyboardTime('915'), '09:15');
        assert.equal(parseKeyboardTime('8.30'), '08:30');
        assert.equal(parseKeyboardTime('9'), '09:00');
        assert.equal(parseKeyboardTime(''), '');
    });

    it('refuses what is not a time', () => {
        assert.equal(parseKeyboardTime('14:000915'), null);
        assert.equal(parseKeyboardTime('25:00'), null);
        assert.equal(parseKeyboardTime('9:1'), null);
    });

    it('lets typing replace the value shown on entry instead of appending to it', () => {
        assert.equal(getTypedTimeDraft('14:00', '14:000915'), '0915');
        assert.equal(getTypedTimeDraft('14:00', '14:0'), '14:0');
        assert.equal(getTypedTimeDraft(null, '14:000915'), '14:000915');
    });

    it('names an unread time beside the field and what stays', () => {
        assert.equal(
            describeUnreadTime('8,3x', '14:00'),
            'Nie rozpoznaliśmy godziny „8,3x”. Wpisz np. 9:15 albo 0915. Zostaje 14:00.',
        );
        assert.equal(
            describeUnreadTime('xx', ''),
            'Nie rozpoznaliśmy godziny „xx”. Wpisz np. 9:15 albo 0915.',
        );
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

// Literal path relative to the runner's cwd (`apps/web`).
const hookSource = readFileSync(
    'src/components/inputs/use-time-input.ts',
    'utf8',
);

describe('the time field hook', () => {
    it('does not open the picker on focus alone', () => {
        const focusHandler = hookSource.slice(
            hookSource.indexOf('const handleInputFocus'),
            hookSource.indexOf('const handleInputClick'),
        );

        assert.ok(focusHandler.length > 0);
        assert.doesNotMatch(focusHandler, /setIsOpen\(true\)/);
    });
});
