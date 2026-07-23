import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

// L26-DS-04: pusty stan mówi „Tablicą" i prowadzi do akcji, a brak
// uprawnienia jest osobnym wzorcem. Strażnik czyta źródła prymitywów
// (ścieżki literalne względem cwd runnera `apps/web`).
const emptyStateSource = readFileSync('src/components/EmptyState.tsx', 'utf8');
const forbiddenStateSource = readFileSync(
    'src/components/ForbiddenState.tsx',
    'utf8',
);

describe('EmptyState w gramatyce „Tablicy"', () => {
    it('kafel ikony to SignTile (motyw DS-03), nie szary kwadrat', () => {
        assert.match(emptyStateSource, /SignTile/);
        assert.doesNotMatch(emptyStateSource, /bg-muted text-muted-foreground/);
    });

    it('powierzchnie mają promień sekcji i zero cienia', () => {
        assert.match(emptyStateSource, /rounded-sm/);
        assert.doesNotMatch(emptyStateSource, /rounded-2xl|rounded-xl/);
        assert.doesNotMatch(emptyStateSource, /shadow-sm/);
    });

    it('tytuł mówi krojem heading i ma slot akcji', () => {
        assert.match(emptyStateSource, /font-heading/);
        assert.match(emptyStateSource, /action/);
    });
});

describe('ForbiddenState — osobny wzorzec braku uprawnienia', () => {
    it('istnieje jako odrębny prymityw z własnym data-slot', () => {
        assert.match(forbiddenStateSource, /data-slot="forbidden-state"/);
    });

    it('kafel w tonie warning z kłódką — odróżnialny od pustego stanu', () => {
        assert.match(forbiddenStateSource, /Lock/);
        assert.match(forbiddenStateSource, /warning-text/);
        assert.doesNotMatch(forbiddenStateSource, /SignTile/);
    });

    it('domyślna treść wyjaśnia rolę i wskazuje następny krok', () => {
        assert.match(forbiddenStateSource, /Brak dostępu do tej sekcji/);
        assert.match(forbiddenStateSource, /poproś właściciela/);
    });

    it('mówi tą samą gramatyką powierzchni co reszta systemu', () => {
        assert.match(forbiddenStateSource, /rounded-sm/);
        assert.match(forbiddenStateSource, /font-heading/);
        assert.doesNotMatch(forbiddenStateSource, /shadow-sm/);
    });
});

describe('skrzynka operacyjna nie kłamie przy 403', () => {
    const inboxCardSource = readFileSync(
        'src/app/(dashboard)/szkoly/[slug]/operacje/components/OperationsInboxCard.tsx',
        'utf8',
    );
    const schoolApiSource = readFileSync(
        'src/app/(dashboard)/szkoly/[slug]/lib/api.ts',
        'utf8',
    );

    it('skrzynka pobiera dane przez queryOrForbidden', () => {
        assert.match(
            schoolApiSource,
            /getSchoolOperationsInbox[\s\S]{0,200}queryOrForbidden/,
        );
    });

    it('karta skrzynki renderuje ForbiddenState przy braku uprawnień', () => {
        assert.match(inboxCardSource, /forbidden \?/);
        assert.match(inboxCardSource, /ForbiddenState/);
    });
});

describe('strony wydruku rozdzielają brak dostępu od braku zapisu (s2)', () => {
    const enrollmentPrintSource = readFileSync(
        'src/app/(dashboard)/szkoly/[slug]/kursanci/[courseuuid]/dokumentacja/wydruk/page.tsx',
        'utf8',
    );
    const lessonPrintSource = readFileSync(
        'src/app/(dashboard)/szkoly/[slug]/lekcje/[lessonUuid]/dokumentacja/wydruk/page.tsx',
        'utf8',
    );
    const schoolApiSource = readFileSync(
        'src/app/(dashboard)/szkoly/[slug]/lib/api.ts',
        'utf8',
    );

    it('oba fetch-e wydruku używają queryOrForbidden', () => {
        assert.match(
            schoolApiSource,
            /getSchoolEnrollmentDocumentationCard[\s\S]{0,260}queryOrForbidden/,
        );
        assert.match(
            schoolApiSource,
            /getSchoolLessonDocumentationExportPayload[\s\S]{0,260}queryOrForbidden/,
        );
    });

    it('obie strony mają gałąź ForbiddenState i osobny komunikat 404', () => {
        for (const source of [enrollmentPrintSource, lessonPrintSource]) {
            assert.match(source, /isForbidden\(/);
            assert.match(source, /ForbiddenState/);
            assert.match(source, /nie istnieje/);
            assert.doesNotMatch(source, /Nie masz dostępu[\s\S]{0,40}albo/);
        }
    });
});
