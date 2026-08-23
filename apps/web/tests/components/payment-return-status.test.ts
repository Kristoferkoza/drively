import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

// L26-UX-04 (P0 z audytu): strona powrotu z bramki płatności mówi prawdziwy
// stan z serwera, redirect nigdy nie potwierdza płatności. Ścieżka literalna
// względem cwd runnera (`apps/web`).
const pageSource = readFileSync(
    'src/app/(dashboard)/wyszukiwarka/kursy/[uuid]/platnosc/sukces/page.tsx',
    'utf8',
);

describe('return from a payment', () => {
    it('reads the real course state instead of assuming success', () => {
        assert.match(pageSource, /getMyCourse/);
        assert.match(pageSource, /payment\?\.status/);
    });

    it('tells the four states apart', () => {
        for (const state of [
            "'succeeded'",
            "'processing'",
            "'failed'",
            "'enrolled'",
        ]) {
            assert.ok(pageSource.includes(state), `brak stanu ${state}`);
        }
        // QA-TESTS-004: bound to the state's own key, so swapping which
        // message belongs to which state breaks this instead of leaving both
        // checks green (both strings would still be present somewhere).
        assert.match(pageSource, /processing:\s*'Płatność w przetwarzaniu/);
        assert.match(pageSource, /failed:\s*'Płatność nie powiodła się/);
    });

    it('congratulations appear only for a confirmed payment', () => {
        assert.doesNotMatch(
            pageSource,
            /const CoursePaymentSuccessPage = \(\) =>/,
        );
        assert.match(pageSource, /succeeded:\s*'Płatność potwierdzona/);
    });

    it('the processing state names the webhook and offers a refresh', () => {
        assert.match(pageSource, /Odśwież status/);
        assert.match(pageSource, /Nie musisz płacić ponownie/);
    });
});
