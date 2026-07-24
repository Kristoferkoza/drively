import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

// L26-DOC-05 s1: karta „Dokumentacja szkolenia" na karcie kursanta — trzy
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

describe('karta dokumentacji szkolenia', () => {
    it('rozróżnia brak dostępu od braku zapisu (DS-04)', () => {
        assert.match(cardSource, /isForbidden\(card\)/);
        assert.match(cardSource, /ForbiddenState/);
        assert.match(cardSource, /Brak zapisu dokumentacji/);
    });

    it('prowadzi do podglądu wydruku — trasa przestaje być sierotą', () => {
        assert.match(cardSource, /dokumentacja\/wydruk/);
        assert.match(cardSource, /Podgląd i wydruk karty/);
    });

    it('statusy kompletności mówią tonami systemu statusów (DS-07)', () => {
        assert.match(cardSource, /ready:[\s\S]{0,60}variant: 'success'/);
        assert.match(cardSource, /warning:[\s\S]{0,60}variant: 'warning'/);
        assert.match(cardSource, /blocked:[\s\S]{0,60}variant: 'destructive'/);
    });

    it('strona kursanta pobiera kartę obok pozostałych danych', () => {
        assert.match(pageSource, /getSchoolEnrollmentDocumentationCard/);
        assert.match(pageSource, /documentationCard=\{documentationCard\}/);
    });
});
