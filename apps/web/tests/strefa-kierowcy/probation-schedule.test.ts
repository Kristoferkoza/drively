import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    PROBATION_LAW_START,
    getProbationSchedule,
} from '@/app/(dashboard)/strefa-kierowcy/po-zdaniu/okres-probny/lib/probationSchedule';

const base = { issueDate: '', isB17: false, birthDate: '' };

describe('getProbationSchedule', () => {
    it('returns EMPTY when the issue date is missing', () => {
        assert.deepEqual(getProbationSchedule(base), { status: 'EMPTY' });
    });

    it('returns EMPTY for a malformed date string', () => {
        assert.deepEqual(
            getProbationSchedule({ ...base, issueDate: '03.09.2026' }),
            { status: 'EMPTY' },
        );
    });

    it('returns EMPTY for a calendar-invalid date', () => {
        assert.deepEqual(
            getProbationSchedule({ ...base, issueDate: '2026-13-45' }),
            { status: 'EMPTY' },
        );
    });

    it('does not cover a licence issued before the law start', () => {
        assert.deepEqual(
            getProbationSchedule({ ...base, issueDate: '2026-09-02' }),
            { status: 'NOT_COVERED' },
        );
    });

    it('covers a licence issued exactly on the law start day', () => {
        const result = getProbationSchedule({
            ...base,
            issueDate: PROBATION_LAW_START,
        });
        assert.equal(result.status, 'COVERED');
    });

    it('counts a one-year points window and a 2-year period in the standard case', () => {
        const result = getProbationSchedule({
            ...base,
            issueDate: '2026-10-15',
        });
        assert.deepEqual(result, {
            status: 'COVERED',
            probationStart: '2026-10-15',
            pointsWindowEnd: '2027-10-15',
            b17RestrictionsEnd: null,
            probationEnd: '2028-10-15',
            endCappedByBirthday: false,
            b17WithoutBirthDate: false,
        });
    });

    it('handles a leap year (issued on 29 Feb)', () => {
        const result = getProbationSchedule({
            ...base,
            issueDate: '2028-02-29',
        });
        assert.equal(result.status, 'COVERED');
        if (result.status === 'COVERED') {
            assert.equal(result.pointsWindowEnd, '2029-02-28');
            assert.equal(result.probationEnd, '2030-02-28');
        }
    });

    it('B17: restrictions end on the 18th birthday and the period end is capped at the 20th birthday', () => {
        // Przy B17 cap 20. urodzin zawsze wypada przed uplywem 3 lat od
        // wydania, wiec 3 pelne lata zdarzaja sie tylko bez daty urodzenia.
        const result = getProbationSchedule({
            issueDate: '2027-07-01',
            isB17: true,
            birthDate: '2010-06-15',
        });
        assert.equal(result.status, 'COVERED');
        if (result.status === 'COVERED') {
            assert.equal(result.b17RestrictionsEnd, '2028-06-15');
            assert.equal(result.probationEnd, '2030-06-15');
            assert.equal(result.endCappedByBirthday, true);
            assert.equal(result.b17WithoutBirthDate, false);
        }
    });

    it('B17 without a birth date: 3 years and the b17WithoutBirthDate flag', () => {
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
            assert.equal(result.b17RestrictionsEnd, null);
        }
    });

    it('B17 treats a birth date later than the issue date as missing', () => {
        const result = getProbationSchedule({
            issueDate: '2027-07-01',
            isB17: true,
            birthDate: '2030-01-01',
        });
        assert.equal(result.status, 'COVERED');
        if (result.status === 'COVERED') {
            assert.equal(result.b17WithoutBirthDate, true);
            assert.equal(result.b17RestrictionsEnd, null);
            assert.equal(result.probationEnd, '2030-07-01');
        }
    });

    it('B17 treats a junk birth date (18th birthday before the issue date) as missing', () => {
        // Osoba 27-letnia nie moze miec prawa jazdy w trybie B17, wiec taka
        // data urodzenia jest niespojna z isB17 i jest ignorowana.
        const result = getProbationSchedule({
            issueDate: '2027-07-01',
            isB17: true,
            birthDate: '2000-01-01',
        });
        assert.equal(result.status, 'COVERED');
        if (result.status === 'COVERED') {
            assert.equal(result.b17WithoutBirthDate, true);
            assert.equal(result.b17RestrictionsEnd, null);
            assert.equal(result.probationEnd, '2030-07-01');
            assert.equal(result.endCappedByBirthday, false);
        }
    });

    it('B17 treats a calendar-invalid birth date as missing', () => {
        const result = getProbationSchedule({
            issueDate: '2027-07-01',
            isB17: true,
            birthDate: '2026-13-45',
        });
        assert.equal(result.status, 'COVERED');
        if (result.status === 'COVERED') {
            assert.equal(result.b17WithoutBirthDate, true);
            assert.equal(result.b17RestrictionsEnd, null);
            assert.equal(result.probationEnd, '2030-07-01');
        }
    });

    it('handles a future issue date normally', () => {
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
