import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
    NEXT_TOP_LEVEL_STATEMENT,
    guardBranch,
} from '../helpers/sourceBranches';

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
        // QA-TESTS-004: `/SignTile/` alone is satisfied by the import line;
        // the opening tag is what proves it is actually rendered.
        assert.match(emptyStateSource, /<SignTile\b/);
        assert.doesNotMatch(emptyStateSource, /bg-muted text-muted-foreground/);
    });

    it('surfaces use the section radius and no shadow', () => {
        assert.match(emptyStateSource, /rounded-lg/);
        assert.doesNotMatch(emptyStateSource, /rounded-2xl|rounded-xl/);
        assert.doesNotMatch(emptyStateSource, /shadow-sm/);
    });

    it('the title speaks in the heading role and has an action slot', () => {
        assert.match(emptyStateSource, /font-heading/);
        // QA-TESTS-004: `/action/` alone is satisfied by the prop's own doc
        // comment; the conditional render is what proves the slot exists.
        assert.match(emptyStateSource, /\{action\s*&&/);
    });
});

describe('ForbiddenState: a pattern of its own for a missing permission', () => {
    it('exists as a separate primitive with its own data-slot', () => {
        assert.match(forbiddenStateSource, /data-slot="forbidden-state"/);
    });

    it('a warning-toned tile with a padlock, distinguishable from an empty state', () => {
        // QA-TESTS-004: the opening tag, not the lucide-react import line.
        assert.match(forbiddenStateSource, /<Lock\b/);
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
        // QA-TESTS-004: one regex binding the ternary's condition to its
        // truthy branch, so swapping ForbiddenState and EmptyState between
        // the two arms breaks this instead of leaving both checks green.
        assert.match(
            inboxCardSource,
            /forbidden\s*\?\s*\(\s*<ForbiddenState\b/,
        );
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
        // QA-TESTS-004: sliced to each guard's own branch, so ForbiddenState
        // and "nie istnieje" each have to be in the branch they claim, not
        // merely somewhere in the file (swapping the two bodies used to leave
        // this green).
        for (const source of [enrollmentPrintSource, lessonPrintSource]) {
            const forbiddenBranch = guardBranch(
                source,
                /if\s*\(\s*isForbidden\(/,
                NEXT_TOP_LEVEL_STATEMENT,
            );
            assert.match(forbiddenBranch, /<ForbiddenState\b/);

            const missingRecordBranch = guardBranch(
                source,
                /if\s*\(!\w+\)/,
                NEXT_TOP_LEVEL_STATEMENT,
            );
            assert.match(missingRecordBranch, /nie istnieje/);
            assert.doesNotMatch(missingRecordBranch, /ForbiddenState/);
            assert.doesNotMatch(source, /Nie masz dostępu[\s\S]{0,40}albo/);
        }
    });
});

describe('the lesson documentation dialog does not blend a missing permission into "nothing here" (QA-WEB-015)', () => {
    // Server actions, not components: the guard's own branches carry
    // distinct messages instead of a `<ForbiddenState>` element.
    const NEXT_ACTION_STATEMENT = /\n {8}(?:if|const|return)\b/;

    const actionsSource = readFileSync(
        'src/app/(dashboard)/szkoly/[slug]/lekcje/lib/actions.ts',
        'utf8',
    );
    const schoolApiSource = readFileSync(
        'src/app/(dashboard)/szkoly/[slug]/lib/api.ts',
        'utf8',
    );
    const amendmentsPanelSource = readFileSync(
        'src/app/(dashboard)/szkoly/[slug]/lekcje/nadchodzace/components/lesson-documentation/LessonDocumentationAmendmentsPanel.tsx',
        'utf8',
    );

    it('the audit log and amendments reads use queryOrForbidden, keeping 403 apart from 404', () => {
        assert.match(
            schoolApiSource,
            /getSchoolLessonDocumentationAuditLog[\s\S]{0,260}queryOrForbidden/,
        );
        assert.match(
            schoolApiSource,
            /getSchoolLessonDocumentationAmendments[\s\S]{0,260}queryOrForbidden/,
        );
    });

    it('the audit log action has a forbidden branch and a separate missing-record branch', () => {
        // QA-TESTS-004: sliced to each guard's own branch, so swapping the
        // two message bodies breaks this instead of leaving both green.
        const forbiddenBranch = guardBranch(
            actionsSource,
            /if\s*\(\s*isForbidden\(auditLog\)/,
            NEXT_ACTION_STATEMENT,
        );
        assert.match(
            forbiddenBranch,
            /Nie masz uprawnień do przeglądania historii zmian/,
        );

        const missingRecordBranch = guardBranch(
            actionsSource,
            /if\s*\(!auditLog\)/,
            NEXT_ACTION_STATEMENT,
        );
        assert.match(missingRecordBranch, /nie istnieje/);
        assert.doesNotMatch(missingRecordBranch, /Nie masz uprawnień/);
    });

    it('the amendments action has a forbidden branch and a separate missing-record branch', () => {
        const forbiddenBranch = guardBranch(
            actionsSource,
            /if\s*\(\s*isForbidden\(amendments\)/,
            NEXT_ACTION_STATEMENT,
        );
        assert.match(
            forbiddenBranch,
            /Nie masz uprawnień do przeglądania korekt/,
        );

        const missingRecordBranch = guardBranch(
            actionsSource,
            /if\s*\(!amendments\)/,
            NEXT_ACTION_STATEMENT,
        );
        assert.match(missingRecordBranch, /nie istnieje/);
        assert.doesNotMatch(missingRecordBranch, /Nie masz uprawnień/);
    });

    it('neither action still speaks the old blended "no access or does not exist" sentence', () => {
        assert.doesNotMatch(actionsSource, /Nie masz dostępu[\s\S]{0,40}albo/);
    });

    it('the amendments panel only claims the list is empty once it was actually fetched without error', () => {
        // Regression guard: this line used to render "Brak korekt dla tego
        // wpisu oficjalnego." even while `errorMessage` (forbidden or failed
        // read) was shown right above it in the same panel.
        assert.match(
            amendmentsPanelSource,
            /!pending && !errorMessage && items\.length === 0/,
        );
    });
});
