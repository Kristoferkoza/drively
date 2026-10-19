import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
    NEXT_TOP_LEVEL_STATEMENT,
    guardBranch,
} from '../helpers/source-branches';

// An empty state leads to an action; a missing permission is a separate
// pattern. This guard reads the primitives' sources, with paths literal
// against the runner's cwd (`apps/web`).
const stateFrameSource = readFileSync('src/components/StateFrame.tsx', 'utf8');
const emptyStateSource = readFileSync('src/components/EmptyState.tsx', 'utf8');
const forbiddenStateSource = readFileSync(
    'src/components/ForbiddenState.tsx',
    'utf8',
);
const sectionStateSources = {
    EmptyState: emptyStateSource,
    ErrorState: readFileSync('src/components/ErrorState.tsx', 'utf8'),
    ForbiddenState: forbiddenStateSource,
    LoadingState: readFileSync('src/components/LoadingState.tsx', 'utf8'),
};

describe('the section state frame in the theme grammar', () => {
    it('the icon tile is a SignTile (DS-03 theme), not a grey square', () => {
        // The opening tag, since `/SignTile/` alone is satisfied by the import line.
        assert.match(stateFrameSource, /<SignTile\b/);
        assert.doesNotMatch(stateFrameSource, /bg-muted text-muted-foreground/);
    });

    it('surfaces use the section radius and no shadow', () => {
        assert.match(stateFrameSource, /rounded-lg/);
        assert.doesNotMatch(stateFrameSource, /rounded-2xl|rounded-xl/);
        assert.doesNotMatch(stateFrameSource, /shadow-sm/);
    });

    it('the title speaks in the heading role and has an action slot', () => {
        assert.match(stateFrameSource, /font-heading/);
        // The conditional render, since `/action/` alone is satisfied by the prop's type.
        assert.match(stateFrameSource, /\{action\s*&&/);
    });

    it('every section state renders through it and keeps no frame of its own', () => {
        for (const [name, source] of Object.entries(sectionStateSources)) {
            assert.match(source, /<StateFrame\b/, name);
            assert.doesNotMatch(source, /cva\(|font-heading|max-w-prose/, name);
        }
    });
});

describe('ForbiddenState: a pattern of its own for a missing permission', () => {
    it('exists as a separate primitive with its own data-slot', () => {
        assert.match(forbiddenStateSource, /data-slot="forbidden-state"/);
    });

    it('a warning-toned tile with a padlock, distinguishable from an empty state', () => {
        assert.match(forbiddenStateSource, /icon=\{Lock\}/);
        assert.match(forbiddenStateSource, /tone="[^"]*warning-text/);
        // The empty state keeps the sign's own blue.
        assert.doesNotMatch(emptyStateSource, /tone=/);
    });

    it('has no copy of its own, so every refusal names its section', () => {
        // A default once told the office to ask the office; the school panel
        // takes its sentence from area-denial.ts instead.
        assert.match(stateFrameSource, /title: string;/);
        assert.match(forbiddenStateSource, /description: ReactNode;/);
        assert.doesNotMatch(
            forbiddenStateSource,
            /title\?:|(title|description) = '/,
        );
    });
});

describe('the operations inbox does not lie on a 403', () => {
    const inboxCardSource = readFileSync(
        'src/app/(dashboard)/szkoly/[slug]/operacje/components/OperationsInboxCard.tsx',
        'utf8',
    );
    const schoolApiSource = readFileSync(
        'src/app/(dashboard)/szkoly/[slug]/lib/api/school.ts',
        'utf8',
    );

    it('the inbox fetches through queryOrForbidden', () => {
        assert.match(
            schoolApiSource,
            /getSchoolOperationsInbox[\s\S]{0,200}queryOrForbidden/,
        );
    });

    it('the inbox card renders the area denial when the permission is missing', () => {
        // One regex binds the ternary's condition to its truthy branch, so swapping
        // AreaDenialState and EmptyState between the arms fails.
        assert.match(
            inboxCardSource,
            /forbidden\s*\?\s*\(\s*<AreaDenialState\b/,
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
        'src/app/(dashboard)/szkoly/[slug]/lib/api/lesson-documentation.ts',
        'utf8',
    );
    const printPageSource = readFileSync(
        'src/app/(dashboard)/szkoly/[slug]/shared/components/DocumentationPrintPage.tsx',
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

    it('the shared print page has an area denial branch and a separate 404 branch', () => {
        // Sliced to each guard's branch, so AreaDenialState and the missing-record message
        // must sit in the branch they claim; swapping the two bodies must fail.
        const forbiddenBranch = guardBranch(
            printPageSource,
            /if\s*\(\s*isForbidden\(/,
            NEXT_TOP_LEVEL_STATEMENT,
        );
        assert.match(forbiddenBranch, /<AreaDenialState\b/);
        assert.doesNotMatch(forbiddenBranch, /missingMessage/);

        const missingRecordBranch = guardBranch(
            printPageSource,
            /if\s*\(!\w+\)/,
            NEXT_TOP_LEVEL_STATEMENT,
        );
        assert.match(missingRecordBranch, /\{missingMessage\}/);
        assert.doesNotMatch(missingRecordBranch, /AreaDenialState/);
    });

    it('both pages render through it with their own 404 message', () => {
        for (const source of [enrollmentPrintSource, lessonPrintSource]) {
            assert.match(source, /<DocumentationPrintPage\b/);
            assert.match(source, /missingMessage="Nie znaleziono [^"]+\."/);
            assert.doesNotMatch(source, /Nie masz dostępu[\s\S]{0,40}albo/);
        }
    });
});

describe('the lesson documentation page does not blend a missing permission into "nothing here" (QA-WEB-015)', () => {
    // The history and the corrections left the window for a page of their own,
    // so the guard that keeps 403 apart from 404 moved with them.
    const pageSource = readFileSync(
        'src/app/(dashboard)/szkoly/[slug]/lekcje/[lessonUuid]/dokumentacja/page.tsx',
        'utf8',
    );
    const schoolApiSource = readFileSync(
        'src/app/(dashboard)/szkoly/[slug]/lib/api/lesson-documentation.ts',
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

    it('each section answers a missing permission with an area denial, not an empty list', () => {
        // The condition and its truthy arm in one regex, so swapping the arms fails.
        assert.match(
            pageSource,
            /isForbidden\(auditLog\)\s*\?\s*\(\s*<AreaDenialState/,
        );
        assert.match(
            pageSource,
            /isForbidden\(amendments\)\s*\?\s*\(\s*<AreaDenialState/,
        );
    });

    it('a lesson without documentation is a separate answer from a missing permission', () => {
        const missingRecordBranch = guardBranch(
            pageSource,
            /if\s*\(!documentation\)/,
            NEXT_TOP_LEVEL_STATEMENT,
        );
        assert.match(missingRecordBranch, /Nie ma takiej dokumentacji/);
        assert.doesNotMatch(missingRecordBranch, /AreaDenialState/);
    });

    it('the page does not speak the old blended "no access or does not exist" sentence', () => {
        assert.doesNotMatch(pageSource, /Nie masz dostępu[\s\S]{0,40}albo/);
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

describe('the no-results icon belongs to a search, not to an empty list', () => {
    const read = (path: string) => readFileSync(path, 'utf8');
    // The props of the first EmptyState tag, up to the title it always carries.
    const emptyStateProps = (source: string) => {
        const start = source.indexOf('<EmptyState\n');
        return source.slice(start, source.indexOf('title=', start));
    };

    it('the empty state defaults to a neutral icon, never SearchX', () => {
        assert.doesNotMatch(
            emptyStateSource,
            /import {[^}]*SearchX|icon = SearchX/,
        );
        assert.match(emptyStateSource, /icon = Inbox/);
    });

    it('the named empty lists carry an icon of their own', () => {
        const lists = {
            courses:
                'src/app/(dashboard)/moje-kursy/components/NoCoursesEmptyState.tsx',
            remedialHours:
                'src/app/(dashboard)/moje-kursy/jazdy-doszkalajace/components/DrivingHourBalanceList.tsx',
            schoolServices:
                'src/app/(dashboard)/szkoly/[slug]/finanse/uslugi/components/ServicesList.tsx',
            schoolMessages:
                'src/app/(dashboard)/szkoly/[slug]/wiadomosci/page.tsx',
        };
        for (const [name, path] of Object.entries(lists)) {
            const props = emptyStateProps(read(path));
            assert.match(props, /icon=\{(?!SearchX)\w+\}/, name);
        }
    });

    it('a filtered list keeps SearchX and an unfiltered one gets its domain icon', () => {
        const filtered = {
            myServices:
                'src/app/(dashboard)/moje-kursy/uslugi/components/MyServiceOrdersSection.tsx',
            reviews: 'src/components/reviews/ReviewsSection.tsx',
        };
        for (const [name, path] of Object.entries(filtered)) {
            assert.match(
                emptyStateProps(read(path)),
                /icon=\{hasActiveFilters \? SearchX : (?!undefined)\w+\}/,
                name,
            );
        }
    });

    it('school search results keep the no-results icon', () => {
        assert.match(
            emptyStateProps(
                read('src/components/school-search/results/SchoolsList.tsx'),
            ),
            /icon=\{SearchX\}/,
        );
    });

    it('the empty school inbox leads to the learners for a reader who can see them', () => {
        const page = read(
            'src/app/(dashboard)/szkoly/[slug]/wiadomosci/page.tsx',
        );
        assert.match(
            page,
            /access\.canViewStudents \? \(\s*<EmptyStateAction\s+href=\{schoolRoutes\.students\.format/,
        );
    });
});
