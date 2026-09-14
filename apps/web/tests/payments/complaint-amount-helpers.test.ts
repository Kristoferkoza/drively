import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    isInvalidRequestedAmount,
    parseRequestedAmount,
} from '@/app/(dashboard)/platnosci/[sessionUuid]/complaint-form/complaint-form-helpers';
import {
    isInvalidRefundAmount,
    parseRefundAmount,
} from '@/app/(dashboard)/platnosci/reklamacje/components/admin-actions/admin-complaint-action-helpers';

// Kwoty reklamacji/zwrotow sa w calych PLN (nie w groszach) - spojnie z
// backendem i z formatMoney. Te testy pilnuja, ze parsery NIE skaluja x100
// (regresja bledu wykrytego w code review 2026-07-01).

describe('parseRefundAmount (admin)', () => {
    it('parses whole PLN without x100 scaling', () => {
        assert.equal(parseRefundAmount('50'), 50);
        assert.equal(parseRefundAmount('500.00'), 500);
    });

    it('accepts a comma as the decimal separator and rounds', () => {
        assert.equal(parseRefundAmount('49,50'), 50);
        assert.equal(parseRefundAmount('49,49'), 49);
    });

    it('returns null for an empty value', () => {
        assert.equal(parseRefundAmount(''), null);
        assert.equal(parseRefundAmount('   '), null);
    });

    it('round-trips the default amount (x100 bug regression)', () => {
        const requestedAmount = 500;
        assert.equal(
            parseRefundAmount(String(requestedAmount)),
            requestedAmount,
        );
    });
});

describe('isInvalidRefundAmount', () => {
    it('rejects null, non-positive values and values above the limit', () => {
        assert.equal(isInvalidRefundAmount(null, 500), true);
        assert.equal(isInvalidRefundAmount(0, 500), true);
        assert.equal(isInvalidRefundAmount(501, 500), true);
    });

    it('accepts an amount within the available limit', () => {
        assert.equal(isInvalidRefundAmount(500, 500), false);
        assert.equal(isInvalidRefundAmount(1, 500), false);
    });
});

describe('parseRequestedAmount (user)', () => {
    it('parses whole PLN without x100 scaling', () => {
        assert.equal(parseRequestedAmount('300'), 300);
        assert.equal(parseRequestedAmount('300.00'), 300);
    });

    it('never returns a negative value', () => {
        assert.equal(parseRequestedAmount('-10'), 0);
    });

    it('returns null for an empty value', () => {
        assert.equal(parseRequestedAmount(''), null);
    });
});

describe('isInvalidRequestedAmount', () => {
    it('treats null (optional amount) as valid', () => {
        assert.equal(isInvalidRequestedAmount(null, 300), false);
    });

    it('rejects an amount above the payment value', () => {
        assert.equal(isInvalidRequestedAmount(301, 300), true);
    });

    it('accepts an amount equal to the payment value (x100 bug regression)', () => {
        assert.equal(
            isInvalidRequestedAmount(parseRequestedAmount('300'), 300),
            false,
        );
    });
});
