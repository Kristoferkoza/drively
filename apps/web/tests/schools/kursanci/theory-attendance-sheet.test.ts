import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    countMarked,
    markVisible,
    savesNothing,
} from '@/app/(dashboard)/szkoly/[slug]/kursanci/teoria/lib/attendance-sheet';

const sheet = {
    anna: 'UNMARKED',
    ola: 'ABSENT',
    jan: 'EXCUSED',
};

describe('the theory attendance sheet', () => {
    it('counts the rows that have an entry', () => {
        assert.equal(countMarked(sheet), 2);
        assert.equal(countMarked({ anna: 'UNMARKED' }), 0);
    });

    it('marks only the rows a search leaves on screen', () => {
        assert.deepEqual(markVisible(sheet, new Set(['anna']), 'PRESENT'), {
            anna: 'PRESENT',
            ola: 'ABSENT',
            jan: 'EXCUSED',
        });
        assert.deepEqual(
            markVisible(sheet, new Set(['anna', 'ola', 'jan']), 'PRESENT'),
            { anna: 'PRESENT', ola: 'PRESENT', jan: 'PRESENT' },
        );
    });

    it('says a save with no entry and nothing saved before changes nothing', () => {
        assert.equal(
            savesNothing({ anna: 'UNMARKED', ola: 'UNMARKED' }, 0),
            true,
        );
        // Clearing a saved sheet is a change: the entries leave the register.
        assert.equal(savesNothing({ anna: 'UNMARKED' }, 3), false);
        assert.equal(savesNothing(sheet, 0), false);
    });
});
