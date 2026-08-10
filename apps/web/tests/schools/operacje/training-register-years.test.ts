import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { TrainingRegister } from '@/app/(dashboard)/szkoly/[slug]/operacje/ksiazka-ewidencji/training-register-schemas';
import {
    formatRegisterYearHeading,
    groupEntriesByRegisterYear,
} from '@/app/(dashboard)/szkoly/[slug]/operacje/ksiazka-ewidencji/training-register-years';

type RegisterEntry = TrainingRegister['entries'][number];

const entry = (
    ordinal: number,
    registerYear: number | null,
): RegisterEntry => ({
    ordinal,
    registerYear,
    enrollmentUuid: `${registerYear}-${ordinal}`,
    fullName: 'Jan Kowalski',
    birthDate: null,
    pkkNumber: '',
    category: 'B',
    courseLabel: '',
    startedAt: null,
    instructorName: '',
    instructorRecordNumber: '',
    theoryHours: 0,
    practiceHours: '0',
    closedAt: null,
    closureReason: '',
    closureReasonLabel: '',
    isClosed: false,
});

describe('the register split into books', () => {
    it('starts a group at every change of year', () => {
        const groups = groupEntriesByRegisterYear([
            entry(1, 2026),
            entry(2, 2026),
            entry(1, 2025),
            entry(2, 2025),
            entry(3, 2025),
        ]);

        assert.deepEqual(
            groups.map((group) => [group.year, group.entries.length]),
            [
                [2026, 2],
                [2025, 3],
            ],
        );
    });

    it('makes the two rows numbered 1 land in different books', () => {
        const groups = groupEntriesByRegisterYear([
            entry(1, 2026),
            entry(1, 2025),
        ]);

        assert.equal(groups.length, 2);
        assert.deepEqual(
            groups.map((group) => group.entries[0].ordinal),
            [1, 1],
        );
    });

    it('keeps entries without a start date in their own book', () => {
        const groups = groupEntriesByRegisterYear([
            entry(1, 2026),
            entry(1, null),
        ]);

        assert.deepEqual(
            groups.map((group) => group.year),
            [2026, null],
        );
        assert.equal(formatRegisterYearHeading(null), 'Bez daty rozpoczęcia');
        assert.equal(formatRegisterYearHeading(2026), 'Rocznik 2026');
    });

    it('does not split a year that the backend returned out of order', () => {
        const groups = groupEntriesByRegisterYear([
            entry(1, 2026),
            entry(1, 2025),
            entry(2, 2026),
        ]);

        assert.equal(groups.length, 2);
        assert.deepEqual(
            groups.map((group) => group.entries.length),
            [2, 1],
        );
    });

    it('reports nothing for an empty register', () => {
        assert.deepEqual(groupEntriesByRegisterYear([]), []);
    });
});
