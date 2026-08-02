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

describe('EmptyState in the theme grammar', () => {
    it('the icon tile is a SignTile (DS-03 theme), not a grey square', () => {
        assert.match(emptyStateSource, /SignTile/);
        assert.doesNotMatch(emptyStateSource, /bg-muted text-muted-foreground/);
    });

    it('surfaces use the section radius and no shadow', () => {
        assert.match(emptyStateSource, /rounded-lg/);
        assert.doesNotMatch(emptyStateSource, /rounded-2xl|rounded-xl/);
        assert.doesNotMatch(emptyStateSource, /shadow-sm/);
    });

    it('the title speaks in the heading role and has an action slot', () => {
        assert.match(emptyStateSource, /font-heading/);
        assert.match(emptyStateSource, /action/);
    });
});

describe('ForbiddenState: a pattern of its own for a missing permission', () => {
    it('exists as a separate primitive with its own data-slot', () => {
        assert.match(forbiddenStateSource, /data-slot="forbidden-state"/);
    });

    it('a warning-toned tile with a padlock, distinguishable from an empty state', () => {
        assert.match(forbiddenStateSource, /Lock/);
        assert.match(forbiddenStateSource, /warning-text/);
        assert.doesNotMatch(forbiddenStateSource, /SignTile/);
    });

    it('the default copy explains the role and points at the next step', () => {
        assert.match(forbiddenStateSource, /Brak dostępu do tej sekcji/);
        assert.match(forbiddenStateSource, /poproś właściciela/);
    });

    it('speaks the same surface grammar as the rest of the system', () => {
        assert.match(forbiddenStateSource, /rounded-lg/);
        assert.match(forbiddenStateSource, /font-heading/);
        assert.doesNotMatch(forbiddenStateSource, /shadow-sm/);
    });
});

describe('the operations inbox does not lie on a 403', () => {
    const inboxCardSource = readFileSync(
        'src/app/(dashboard)/szkoly/[slug]/operacje/components/OperationsInboxCard.tsx',
        'utf8',
    );
    const schoolApiSource = readFileSync(
        'src/app/(dashboard)/szkoly/[slug]/lib/api.ts',
        'utf8',
    );

    it('the inbox fetches through queryOrForbidden', () => {
        assert.match(
            schoolApiSource,
            /getSchoolOperationsInbox[\s\S]{0,200}queryOrForbidden/,
        );
    });

    it('the inbox card renders ForbiddenState when the permission is missing', () => {
        assert.match(inboxCardSource, /forbidden \?/);
        assert.match(inboxCardSource, /ForbiddenState/);
    });
});

describe('the print pages separate no access from no enrolment (s2)', () => {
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

    it('both print fetches use queryOrForbidden', () => {
        assert.match(
            schoolApiSource,
            /getSchoolEnrollmentDocumentationCard[\s\S]{0,260}queryOrForbidden/,
        );
        assert.match(
            schoolApiSource,
            /getSchoolLessonDocumentationExportPayload[\s\S]{0,260}queryOrForbidden/,
        );
    });

    it('both pages have a ForbiddenState branch and a separate 404 message', () => {
        for (const source of [enrollmentPrintSource, lessonPrintSource]) {
            assert.match(source, /isForbidden\(/);
            assert.match(source, /ForbiddenState/);
            assert.match(source, /nie istnieje/);
            assert.doesNotMatch(source, /Nie masz dostępu[\s\S]{0,40}albo/);
        }
    });
});
