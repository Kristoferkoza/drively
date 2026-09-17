import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { displayPkkNumber, formatPkkNumber, toPkkDigits } from '@/lib/pkk';

describe('toPkkDigits', () => {
    it('keeps digits and drops whatever the office pasted around them', () => {
        assert.equal(
            toPkkDigits('PKK 93612 51232 00076 00056'),
            '93612512320007600056',
        );
        assert.equal(toPkkDigits('9361-2512/32'), '9361251232');
    });

    it('cannot overflow the real length', () => {
        assert.equal(toPkkDigits('1'.repeat(40)).length, 20);
    });
});

describe('formatPkkNumber', () => {
    it('groups by five, the way the number is printed', () => {
        assert.equal(
            formatPkkNumber('93612512320007600056'),
            '93612 51232 00076 00056',
        );
    });

    it('groups a partial number without adding a trailing separator', () => {
        assert.equal(formatPkkNumber('93612'), '93612');
        assert.equal(formatPkkNumber('936125'), '93612 5');
        assert.equal(formatPkkNumber(''), '');
    });
});

describe('displayPkkNumber', () => {
    it('groups a real number', () => {
        assert.equal(
            displayPkkNumber('93612512320007600056'),
            '93612 51232 00076 00056',
        );
    });

    it('shows a value that was never a number as it is stored', () => {
        // Grouping would strip the letters and leave a plausible looking "001".
        assert.equal(displayPkkNumber('PKK-DEMO-001'), 'PKK-DEMO-001');
    });

    it('leaves an empty value empty', () => {
        assert.equal(displayPkkNumber(''), '');
    });
});
