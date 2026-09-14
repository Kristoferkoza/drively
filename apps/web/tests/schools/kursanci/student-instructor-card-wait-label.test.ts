import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
    NEXT_TOP_LEVEL_STATEMENT,
    guardBranch,
} from '../../helpers/source-branches';

// QA-WEB-050: the queue list's "OCZEKUJĄCY" tile counts active students with
// no assigned instructor, school-wide. This card's row counts students
// waiting for the same preferred instructor as this one, a different measure
// that the backend hardcodes to 0 once an instructor is assigned or while the
// student has not indicated a preferred instructor. Ścieżka literalna
// względem cwd runnera (`apps/web`).
const cardSource = readFileSync(
    'src/app/(dashboard)/szkoly/[slug]/kursanci/components/StudentInstructorCard.tsx',
    'utf8',
);

describe('student instructor card, preferred-instructor wait row', () => {
    it('never reuses the queue list wording for this different measure', () => {
        assert.doesNotMatch(cardSource, /Oczekujący:/);
        assert.match(cardSource, /Czekający na wybranego instruktora/);
    });

    it('says the figure does not apply once an instructor is assigned', () => {
        // QA-TESTS-004: sliced to the ASSIGNED guard's own branch, so
        // swapping the ASSIGNED and UNKNOWN return values breaks this
        // instead of leaving both checks green.
        const assignedBranch = guardBranch(
            cardSource,
            /if\s*\(\s*waitEstimate\.level === 'ASSIGNED'\s*\)/,
            NEXT_TOP_LEVEL_STATEMENT,
        );
        assert.match(assignedBranch, /'Nie dotyczy'/);
    });

    it('says the figure is not indicated when no instructor was chosen', () => {
        const unknownBranch = guardBranch(
            cardSource,
            /if\s*\(\s*waitEstimate\.level === 'UNKNOWN'\s*\)/,
            NEXT_TOP_LEVEL_STATEMENT,
        );
        assert.match(unknownBranch, /'Nie wskazano'/);
    });

    it('keeps the real measurement for the branch that actually counts it', () => {
        assert.match(
            cardSource,
            /return String\(waitEstimate\.waitingStudentsCount\)/,
        );
    });
});
