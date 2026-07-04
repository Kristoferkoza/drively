import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    PROBATION_LAW_START,
    getProbationSchedule,
} from '@/app/(dashboard)/strefa-kierowcy/po-zdaniu/okres-probny/lib/probationSchedule';

const base = { issueDate: '', isB17: false, birthDate: '' };

describe('getProbationSchedule', () => {
    it('zwraca EMPTY przy braku daty wydania', () => {
        assert.deepEqual(getProbationSchedule(base), { status: 'EMPTY' });
    });

    it('zwraca EMPTY przy niepoprawnym stringu daty', () => {
        assert.deepEqual(
            getProbationSchedule({ ...base, issueDate: '03.09.2026' }),
            { status: 'EMPTY' },
        );
    });

    it('nie obejmuje prawa jazdy wydanego przed startem przepisów', () => {
        assert.deepEqual(
            getProbationSchedule({ ...base, issueDate: '2026-09-02' }),
            { status: 'NOT_COVERED' },
        );
    });

    it('obejmuje prawo jazdy wydane dokladnie w dniu startu przepisów', () => {
        const result = getProbationSchedule({
            ...base,
            issueDate: PROBATION_LAW_START,
        });
        assert.equal(result.status, 'COVERED');
    });

    it('standardowo liczy 8 miesiecy ograniczen i 2 lata okresu', () => {
        const result = getProbationSchedule({
            ...base,
            issueDate: '2026-10-15',
        });
        assert.deepEqual(result, {
            status: 'COVERED',
            probationStart: '2026-10-15',
            restrictionsEnd: '2027-06-15',
            probationEnd: '2028-10-15',
            endCappedByBirthday: false,
            b17WithoutBirthDate: false,
        });
    });

    it('domyka koncowke miesiaca przy 8 miesiacach (31.10 -> 30.06)', () => {
        const result = getProbationSchedule({
            ...base,
            issueDate: '2026-10-31',
        });
        assert.equal(result.status, 'COVERED');
        assert.equal(
            result.status === 'COVERED' && result.restrictionsEnd,
            '2027-06-30',
        );
    });

    it('obsluguje rok przestepny (wydanie 29.02)', () => {
        const result = getProbationSchedule({
            ...base,
            issueDate: '2028-02-29',
        });
        assert.equal(result.status, 'COVERED');
        if (result.status === 'COVERED') {
            assert.equal(result.restrictionsEnd, '2028-10-29');
            assert.equal(result.probationEnd, '2030-02-28');
        }
    });

    it('B17: 3 lata, gdy 20. urodziny wypadaja pozniej', () => {
        // Przy B17 cap 20. urodzin zawsze wypada przed uplywem 3 lat od
        // wydania, wiec 3 pelne lata zdarzaja sie tylko bez daty urodzenia.
        const result = getProbationSchedule({
            issueDate: '2027-07-01',
            isB17: true,
            birthDate: '2010-06-15',
        });
        assert.equal(result.status, 'COVERED');
        if (result.status === 'COVERED') {
            assert.equal(result.probationEnd, '2030-06-15');
            assert.equal(result.endCappedByBirthday, true);
            assert.equal(result.b17WithoutBirthDate, false);
        }
    });

    it('B17 bez daty urodzenia: 3 lata i flaga b17WithoutBirthDate', () => {
        const result = getProbationSchedule({
            issueDate: '2027-07-01',
            isB17: true,
            birthDate: '',
        });
        assert.equal(result.status, 'COVERED');
        if (result.status === 'COVERED') {
            assert.equal(result.probationEnd, '2030-07-01');
            assert.equal(result.endCappedByBirthday, false);
            assert.equal(result.b17WithoutBirthDate, true);
        }
    });

    it('B17 z data urodzenia po dacie wydania traktuje ja jak brak', () => {
        const result = getProbationSchedule({
            issueDate: '2027-07-01',
            isB17: true,
            birthDate: '2030-01-01',
        });
        assert.equal(result.status, 'COVERED');
        if (result.status === 'COVERED') {
            assert.equal(result.b17WithoutBirthDate, true);
            assert.equal(result.probationEnd, '2030-07-01');
        }
    });

    it('przyszla data wydania jest obslugiwana normalnie', () => {
        const result = getProbationSchedule({
            ...base,
            issueDate: '2030-01-10',
        });
        assert.equal(result.status, 'COVERED');
        if (result.status === 'COVERED') {
            assert.equal(result.probationEnd, '2032-01-10');
        }
    });
});
