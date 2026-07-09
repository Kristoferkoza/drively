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

    it('zwraca EMPTY przy dacie niepoprawnej kalendarzowo', () => {
        assert.deepEqual(
            getProbationSchedule({ ...base, issueDate: '2026-13-45' }),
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

    it('standardowo liczy roczne okno punktowe i 2 lata okresu', () => {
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

    it('obsluguje rok przestepny (wydanie 29.02)', () => {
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

    it('B17: koniec ograniczen w 18. urodziny i cap konca okresu w 20. urodziny', () => {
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
            assert.equal(result.b17RestrictionsEnd, null);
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
            assert.equal(result.b17RestrictionsEnd, null);
            assert.equal(result.probationEnd, '2030-07-01');
        }
    });

    it('B17 ze smieciowa data urodzenia (18. urodziny przed wydaniem) traktuje ja jak brak', () => {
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

    it('B17 z data urodzenia niepoprawna kalendarzowo traktuje ja jak brak', () => {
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
