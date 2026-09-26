import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
    NEXT_TOP_LEVEL_STATEMENT,
    guardBranch,
} from '../../helpers/source-branches';

// L26-DOC-05 s1: karta „Dokumentacja szkolenia" na karcie kursanta, trzy
// uczciwe gałęzie (brak dostępu / brak zapisu / dane) i wejście do wydruku.
// Ścieżka literalna względem cwd runnera (`apps/web`).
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
        // QA-TESTS-004: sliced to each guard's own branch, so swapping the
        // AreaDenialState and EmptyState bodies breaks this instead of
        // leaving both checks green.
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
        assert.match(cardSource, /ready:[\s\S]{0,60}variant: 'success'/);
        assert.match(cardSource, /warning:[\s\S]{0,60}variant: 'warning'/);
        assert.match(cardSource, /blocked:[\s\S]{0,60}variant: 'destructive'/);
    });

    it('the student page fetches the card alongside the rest of the data', () => {
        assert.match(pageSource, /getSchoolEnrollmentDocumentationCard/);
        assert.match(pageSource, /documentationCard=\{documentationCard\}/);
    });
});
