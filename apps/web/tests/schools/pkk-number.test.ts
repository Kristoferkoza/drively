import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    formatPkkNumber,
    isPkkNumberComplete,
    toPkkDigits,
} from '@/lib/course-readiness/pkk';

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

describe('isPkkNumberComplete', () => {
    it('accepts an empty field, because the number often arrives later', () => {
        assert.equal(isPkkNumberComplete(''), true);
        assert.equal(isPkkNumberComplete('   '), true);
    });

    it('accepts exactly twenty digits, however they were spaced', () => {
        assert.equal(isPkkNumberComplete('93612 51232 00076 00056'), true);
        assert.equal(isPkkNumberComplete('93612512320007600056'), true);
    });

    it('rejects a number that is too short', () => {
        assert.equal(isPkkNumberComplete('93612 51232'), false);
    });
});
