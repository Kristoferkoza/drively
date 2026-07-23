import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

// L26-UX-04 (P0 z audytu): strona powrotu z bramki płatności mówi prawdziwy
// stan z serwera — redirect nigdy nie potwierdza płatności. Ścieżka literalna
// względem cwd runnera (`apps/web`).
const pageSource = readFileSync(
    'src/app/(dashboard)/wyszukiwarka/kursy/[uuid]/platnosc/sukces/page.tsx',
    'utf8',
);

describe('powrót z płatności', () => {
    it('czyta prawdziwy stan kursu zamiast zakładać sukces', () => {
        assert.match(pageSource, /getMyCourse/);
        assert.match(pageSource, /payment\?\.status/);
    });

    it('rozróżnia cztery stany', () => {
        for (const state of [
            "'succeeded'",
            "'processing'",
            "'failed'",
            "'enrolled'",
        ]) {
            assert.ok(pageSource.includes(state), `brak stanu ${state}`);
        }
        assert.match(pageSource, /Płatność w przetwarzaniu/);
        assert.match(pageSource, /Płatność nie powiodła się/);
    });

    it('gratulacje pojawiają się wyłącznie przy potwierdzonej płatności', () => {
        assert.doesNotMatch(
            pageSource,
            /const CoursePaymentSuccessPage = \(\) =>/,
        );
        assert.match(pageSource, /succeeded:\s*'Płatność potwierdzona/);
    });

    it('stan w przetwarzaniu nazywa webhook i daje odświeżenie', () => {
        assert.match(pageSource, /Odśwież status/);
        assert.match(pageSource, /Nie musisz płacić ponownie/);
    });
});
