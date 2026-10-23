import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    PROBATION_LAW_START,
    getProbationSchedule,
    getProbationScheduleRows,
} from '@/app/(dashboard)/strefa-kierowcy/po-zdaniu/okres-probny/lib/probation-schedule';

const base = {
    startDate: '',
    hasTemporaryELicense: false,
    isB17: false,
    birthDate: '',
};

describe('getProbationSchedule', () => {
    it('returns EMPTY when the start date is missing', () => {
        assert.deepEqual(getProbationSchedule(base), { status: 'EMPTY' });
    });

    it('returns EMPTY for a malformed date string', () => {
        assert.deepEqual(
            getProbationSchedule({ ...base, startDate: '03.09.2026' }),
            { status: 'EMPTY' },
        );
    });

    it('returns EMPTY for a calendar-invalid date', () => {
        assert.deepEqual(
            getProbationSchedule({ ...base, startDate: '2026-13-45' }),
            { status: 'EMPTY' },
        );
    });

    it('does not cover a licence issued before the law start', () => {
        assert.deepEqual(
            getProbationSchedule({ ...base, startDate: '2026-09-02' }),
            { status: 'NOT_COVERED' },
        );
    });

    // The one date the boundary can be wrong on: the day before the law starts applying.
    it('does not cover a licence issued on 3 September, the day before the law starts', () => {
        assert.deepEqual(
            getProbationSchedule({ ...base, startDate: '2026-09-03' }),
            { status: 'NOT_COVERED' },
        );
    });

    it('covers a licence issued exactly on the law start day', () => {
        const result = getProbationSchedule({
            ...base,
            startDate: PROBATION_LAW_START,
        });
        assert.equal(result.status, 'COVERED');
    });

    it('counts a one-year points window and a 2-year period in the standard case', () => {
        const result = getProbationSchedule({
            ...base,
            startDate: '2026-10-15',
        });
        assert.deepEqual(result, {
            status: 'COVERED',
            probationStart: '2026-10-15',
            pointsWindowEnd: '2027-10-15',
            pointsWindowApproximated: false,
            b17TerritorialRestrictionEnd: null,
            b17ChaperoneRequirementEnd: null,
            probationEnd: '2028-10-15',
            endCappedByBirthday: false,
            b17WithoutBirthDate: false,
        });
    });

    it('handles a leap year (issued on 29 Feb)', () => {
        const result = getProbationSchedule({
            ...base,
            startDate: '2028-02-29',
        });
        assert.equal(result.status, 'COVERED');
        if (result.status === 'COVERED') {
            assert.equal(result.pointsWindowEnd, '2029-02-28');
            assert.equal(result.probationEnd, '2030-02-28');
        }
    });

    it('marks the points window as approximated for a temporary e-licence', () => {
        const result = getProbationSchedule({
            ...base,
            startDate: '2026-10-15',
            hasTemporaryELicense: true,
        });
        assert.equal(result.status, 'COVERED');
        if (result.status === 'COVERED') {
            assert.equal(result.pointsWindowApproximated, true);
            assert.equal(result.probationStart, '2026-10-15');
        }
    });

    it('B17: chaperone window (6 months) ends before the territorial window (18th birthday)', () => {
        const result = getProbationSchedule({
            startDate: '2027-07-01',
            hasTemporaryELicense: false,
            isB17: true,
            birthDate: '2010-06-15',
        });
        assert.equal(result.status, 'COVERED');
        if (result.status === 'COVERED') {
            assert.equal(result.b17ChaperoneRequirementEnd, '2028-01-01');
            assert.equal(result.b17TerritorialRestrictionEnd, '2028-06-15');
            assert.equal(result.probationEnd, '2030-06-15');
            assert.equal(result.endCappedByBirthday, true);
            assert.equal(result.b17WithoutBirthDate, false);
        }
    });

    it('B17: chaperone window is capped by the 18th birthday when that comes first', () => {
        // Issued 3 months before the 18th birthday: 6 months from issue
        // would fall after the birthday, so the chaperone requirement ends
        // earlier, on the birthday itself.
        const result = getProbationSchedule({
            startDate: '2027-07-01',
            hasTemporaryELicense: false,
            isB17: true,
            birthDate: '2009-10-01',
        });
        assert.equal(result.status, 'COVERED');
        if (result.status === 'COVERED') {
            assert.equal(result.b17TerritorialRestrictionEnd, '2027-10-01');
            assert.equal(result.b17ChaperoneRequirementEnd, '2027-10-01');
        }
    });

    it('B17 without a birth date: 3 years and the b17WithoutBirthDate flag', () => {
        const result = getProbationSchedule({
            startDate: '2027-07-01',
            hasTemporaryELicense: false,
            isB17: true,
            birthDate: '',
        });
        assert.equal(result.status, 'COVERED');
        if (result.status === 'COVERED') {
            assert.equal(result.probationEnd, '2030-07-01');
            assert.equal(result.endCappedByBirthday, false);
            assert.equal(result.b17WithoutBirthDate, true);
            assert.equal(result.b17TerritorialRestrictionEnd, null);
            assert.equal(result.b17ChaperoneRequirementEnd, null);
        }
    });

    it('B17 treats a birth date later than the start date as missing', () => {
        const result = getProbationSchedule({
            startDate: '2027-07-01',
            hasTemporaryELicense: false,
            isB17: true,
            birthDate: '2030-01-01',
        });
        assert.equal(result.status, 'COVERED');
        if (result.status === 'COVERED') {
            assert.equal(result.b17WithoutBirthDate, true);
            assert.equal(result.b17TerritorialRestrictionEnd, null);
            assert.equal(result.b17ChaperoneRequirementEnd, null);
            assert.equal(result.probationEnd, '2030-07-01');
        }
    });

    it('B17 treats a junk birth date (18th birthday before the start date) as missing', () => {
        // A 27-year-old cannot hold a B17 licence, so this birth date is
        // inconsistent with isB17 and gets ignored.
        const result = getProbationSchedule({
            startDate: '2027-07-01',
            hasTemporaryELicense: false,
            isB17: true,
            birthDate: '2000-01-01',
        });
        assert.equal(result.status, 'COVERED');
        if (result.status === 'COVERED') {
            assert.equal(result.b17WithoutBirthDate, true);
            assert.equal(result.b17TerritorialRestrictionEnd, null);
            assert.equal(result.b17ChaperoneRequirementEnd, null);
            assert.equal(result.probationEnd, '2030-07-01');
            assert.equal(result.endCappedByBirthday, false);
        }
    });

    it('B17 treats a calendar-invalid birth date as missing', () => {
        const result = getProbationSchedule({
            startDate: '2027-07-01',
            hasTemporaryELicense: false,
            isB17: true,
            birthDate: '2026-13-45',
        });
        assert.equal(result.status, 'COVERED');
        if (result.status === 'COVERED') {
            assert.equal(result.b17WithoutBirthDate, true);
            assert.equal(result.b17TerritorialRestrictionEnd, null);
            assert.equal(result.probationEnd, '2030-07-01');
        }
    });

    it('handles a future start date normally', () => {
        const result = getProbationSchedule({
            ...base,
            startDate: '2030-01-10',
        });
        assert.equal(result.status, 'COVERED');
        if (result.status === 'COVERED') {
            assert.equal(result.probationEnd, '2032-01-10');
        }
    });
});

describe('getProbationScheduleRows', () => {
    const rowsFor = (input: typeof base) =>
        getProbationScheduleRows(
            getProbationSchedule(input),
            input.hasTemporaryELicense,
        );

    it('returns no rows unless the schedule is covered', () => {
        assert.deepEqual(rowsFor(base), []);
        assert.deepEqual(rowsFor({ ...base, startDate: '2026-09-03' }), []);
    });

    it('orders the rows by date when the 18th birthday falls after the points window', () => {
        const rows = rowsFor({
            startDate: '2027-07-01',
            hasTemporaryELicense: false,
            isB17: true,
            birthDate: '2010-09-01',
        });

        assert.deepEqual(
            rows.map((row) => [row.date, row.label]),
            [
                ['2027-07-01', 'Start okresu próbnego'],
                ['2028-01-01', 'Koniec obowiązku pasażera-opiekuna (B17)'],
                ['2028-07-01', 'Koniec surowego okna punktowego'],
                [
                    '2028-09-01',
                    '18. urodziny - koniec ograniczenia terytorialnego (B17)',
                ],
                ['2030-07-01', 'Koniec okresu próbnego'],
            ],
        );
    });

    it('adds both B17 rows and says the 20th birthday shortened the period', () => {
        const rows = rowsFor({
            startDate: '2027-07-01',
            hasTemporaryELicense: false,
            isB17: true,
            birthDate: '2010-06-15',
        });

        assert.deepEqual(
            rows.map((row) => row.date),
            [
                '2027-07-01',
                '2028-01-01',
                '2028-06-15',
                '2028-07-01',
                '2030-06-15',
            ],
        );
        assert.equal(rows.at(-1)?.description, 'skrócony przez 20. urodziny');
    });

    it('asks for the birth date on a B17 licence without one', () => {
        const rows = rowsFor({
            startDate: '2027-07-01',
            hasTemporaryELicense: false,
            isB17: true,
            birthDate: '',
        });

        assert.equal(rows.length, 3);
        assert.ok(rows.every((row) => !row.label.includes('B17')));
        assert.equal(
            rows.at(-1)?.description,
            'przy B17 podaj datę urodzenia, bo 20. urodziny mogą skrócić ten termin',
        );
    });

    it('counts from the exam day for a temporary e-licence', () => {
        const [start, points] = rowsFor({
            ...base,
            startDate: '2026-10-15',
            hasTemporaryELicense: true,
        });

        assert.match(start?.description ?? '', /mObywatelu/);
        assert.match(points?.description ?? '', /liczony tu od dnia egzaminu/);
    });
});
