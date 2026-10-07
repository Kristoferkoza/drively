import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { TrainingRegister } from '@/app/(dashboard)/szkoly/[slug]/operacje/ksiazka-ewidencji/training-register-schemas';
import { filterRegisterEntriesByName } from '@/app/(dashboard)/szkoly/[slug]/operacje/ksiazka-ewidencji/training-register-search';

type RegisterEntry = TrainingRegister['entries'][number];

const entry = (ordinal: number, fullName: string): RegisterEntry => ({
    ordinal,
    registerYear: 2026,
    enrollmentUuid: `2026-${ordinal}`,
    fullName,
    birthDate: null,
    pkkNumber: '',
    category: 'B',
    startedAt: null,
    instructorName: '',
    instructorRecordNumber: '',
    theoryHours: 0,
    practiceHours: 0,
    closedAt: null,
    closureReasonLabel: '',
    isClosed: false,
});

const entries = [
    entry(1, 'Anna Mazur'),
    entry(2, 'Karolina Zielińska'),
    entry(3, 'Łukasz Pietrzak'),
];

describe('finding a person in the training register', () => {
    it('matches a surname typed without Polish letters', () => {
        assert.deepEqual(
            filterRegisterEntriesByName(entries, 'zielinska').map(
                (e) => e.fullName,
            ),
            ['Karolina Zielińska'],
        );
        assert.deepEqual(
            filterRegisterEntriesByName(entries, 'lukasz').map(
                (e) => e.ordinal,
            ),
            [3],
        );
    });

    it('keeps the ordinal the entry has in the book', () => {
        const [found] = filterRegisterEntriesByName(entries, 'Pietrzak');
        assert.equal(found?.ordinal, 3);
    });

    it('lists everyone for an empty query', () => {
        assert.equal(filterRegisterEntriesByName(entries, '  ').length, 3);
    });
});
