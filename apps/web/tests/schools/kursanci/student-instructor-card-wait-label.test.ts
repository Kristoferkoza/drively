import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
    NEXT_TOP_LEVEL_STATEMENT,
    guardBranch,
} from '../../helpers/source-branches';

// This card counts students waiting for the same preferred instructor, which the backend
// reports as 0 once one is assigned; the queue tile counts all without one.
// Path literal against the runner cwd (`apps/web`).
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
        // Sliced to the ASSIGNED guard's branch, so swapping the ASSIGNED and UNKNOWN
        // return values fails.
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
