import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
    NEXT_TOP_LEVEL_STATEMENT,
    guardBranch,
} from '../../helpers/source-branches';

// The training documentation card on the student card: three honest branches (no access,
// no enrollment, data) and the way into the printout. Path literal against the runner cwd.
const cardSource = readFileSync(
    'src/app/(dashboard)/szkoly/[slug]/kursanci/components/StudentDocumentationCard.tsx',
    'utf8',
);
const pageSource = readFileSync(
    'src/app/(dashboard)/szkoly/[slug]/kursanci/[courseuuid]/StudentDetailsPageContent.tsx',
    'utf8',
);

describe('training documentation card', () => {
    it('tells no access from no enrolment (DS-04)', () => {
        // Sliced to each guard's branch, so swapping the AreaDenialState and EmptyState
        // bodies fails.
        const forbiddenBranch = guardBranch(
            cardSource,
            /if\s*\(\s*isForbidden\(card\)/,
            NEXT_TOP_LEVEL_STATEMENT,
        );
        assert.match(forbiddenBranch, /<AreaDenialState\b/);

        const missingRecordBranch = guardBranch(
            cardSource,
            /if\s*\(!card\)/,
            NEXT_TOP_LEVEL_STATEMENT,
        );
        assert.match(missingRecordBranch, /Brak zapisu dokumentacji/);
        assert.doesNotMatch(missingRecordBranch, /AreaDenialState/);
    });

    it('leads to the print preview, so the route stops being an orphan', () => {
        assert.match(cardSource, /dokumentacja\/wydruk/);
        assert.match(cardSource, /Podgląd i wydruk karty/);
    });

    it('completeness statuses speak in the status-system tones (DS-07)', () => {
        // The tones themselves are unit-tested with getDocumentationCardBadges.
        assert.match(
            cardSource,
            /getDocumentationCardBadges\(\s*card\.completeness\.status,\s*card\.totals\.practiceHoursReconciled,\s*\)/,
        );
        assert.match(
            cardSource,
            /badges\.map\(\(badge\) => \([\s\S]*?<Badge key=\{badge\.label\} variant=\{badge\.variant\}>/,
        );
    });

    it('names a counter mismatch and points to the gaps', () => {
        const mismatch = guardBranch(
            cardSource,
            /\{!card\.totals\.practiceHoursReconciled && \(/,
            /\n {12}\)\}/,
        );
        assert.match(mismatch, /Wpisy oficjalne:/);
        assert.match(mismatch, /licznik kursu:/);
        assert.match(
            mismatch,
            /href=\{printHref\}[\s\S]*?Sprawdź braki na podglądzie karty/,
        );
    });

    it('the student page fetches the card alongside the rest of the data', () => {
        assert.match(pageSource, /getSchoolEnrollmentDocumentationCard/);
        assert.match(pageSource, /documentationCard=\{documentationCard\}/);
    });
});
