import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    isInvalidRequestedAmount,
    parseRequestedAmount,
} from '@/app/(dashboard)/platnosci/[sessionUuid]/complaint-form/complaintFormHelpers';
import {
    isInvalidRefundAmount,
    parseRefundAmount,
} from '@/app/(dashboard)/platnosci/reklamacje/components/admin-actions/adminComplaintActionHelpers';

// Kwoty reklamacji/zwrotow sa w calych PLN (nie w groszach) - spojnie z
// backendem i z formatMoney. Te testy pilnuja, ze parsery NIE skaluja x100
// (regresja bledu wykrytego w code review 2026-07-01).

describe('parseRefundAmount (admin)', () => {
    it('parsuje cale PLN bez skalowania x100', () => {
        assert.equal(parseRefundAmount('50'), 50);
        assert.equal(parseRefundAmount('500.00'), 500);
    });

    it('akceptuje przecinek jako separator dziesietny i zaokragla', () => {
        assert.equal(parseRefundAmount('49,50'), 50);
        assert.equal(parseRefundAmount('49,49'), 49);
    });

    it('zwraca null dla pustej wartosci', () => {
        assert.equal(parseRefundAmount(''), null);
        assert.equal(parseRefundAmount('   '), null);
    });

    it('round-trip domyslnej kwoty (regresja bledu x100)', () => {
        const requestedAmount = 500;
        assert.equal(
            parseRefundAmount(String(requestedAmount)),
            requestedAmount,
        );
    });
});

describe('isInvalidRefundAmount', () => {
    it('odrzuca null, wartosci niedodatnie i powyzej limitu', () => {
        assert.equal(isInvalidRefundAmount(null, 500), true);
        assert.equal(isInvalidRefundAmount(0, 500), true);
        assert.equal(isInvalidRefundAmount(501, 500), true);
    });

    it('akceptuje kwote w dostepnym limicie', () => {
        assert.equal(isInvalidRefundAmount(500, 500), false);
        assert.equal(isInvalidRefundAmount(1, 500), false);
    });
});

describe('parseRequestedAmount (uzytkownik)', () => {
    it('parsuje cale PLN bez skalowania x100', () => {
        assert.equal(parseRequestedAmount('300'), 300);
        assert.equal(parseRequestedAmount('300.00'), 300);
    });

    it('nigdy nie zwraca wartosci ujemnej', () => {
        assert.equal(parseRequestedAmount('-10'), 0);
    });

    it('zwraca null dla pustej wartosci', () => {
        assert.equal(parseRequestedAmount(''), null);
    });
});

describe('isInvalidRequestedAmount', () => {
    it('traktuje null (kwota opcjonalna) jako poprawne', () => {
        assert.equal(isInvalidRequestedAmount(null, 300), false);
    });

    it('odrzuca kwote powyzej wartosci platnosci', () => {
        assert.equal(isInvalidRequestedAmount(301, 300), true);
    });

    it('akceptuje kwote rowna wartosci platnosci (regresja bledu x100)', () => {
        assert.equal(
            isInvalidRequestedAmount(parseRequestedAmount('300'), 300),
            false,
        );
    });
});
