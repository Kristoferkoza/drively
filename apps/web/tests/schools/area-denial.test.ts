import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import {
    describeAreaDenial,
    describedRequirements,
    formatAskSentence,
} from '@/app/(dashboard)/szkoly/[slug]/shared/lib/area-denial';
import { resolveDenialBack } from '@/app/(dashboard)/szkoly/[slug]/shared/lib/area-denial-back';
import { schoolRoutes } from '@/lib/routes';
import {
    INSTRUCTOR_WORK_PERMISSIONS,
    PERMISSION_PAIRS,
    describePermissionGrant,
} from '@/lib/work-permissions';

import { buildSchoolPolicy } from '../helpers/school-policy';

const PANEL = join(
    process.cwd(),
    'src',
    'app',
    '(dashboard)',
    'szkoly',
    '[slug]',
);

const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = join(dir, entry.name);
        return entry.isDirectory() ? walk(full) : [full];
    });

/**
 * Every requirement the panel gates on, read from the source: a hand-written list goes
 * stale, and a section without copy answers "Nie znaleziono strony".
 */
const gatedRequirements = (): { requirement: string; file: string }[] => {
    const found: { requirement: string; file: string }[] = [];

    for (const file of walk(PANEL)) {
        if (!file.endsWith('.tsx') && !file.endsWith('.ts')) continue;
        const source = readFileSync(file, 'utf8');

        for (const call of source.matchAll(
            /getSchoolAccessOrForbidden\(\s*slug\s*,\s*\{([\s\S]*?)\}\s*\)/g,
        )) {
            const options = call[1] ?? '';
            const named = options.match(/denyAs:\s*'([^']+)'/);
            if (named) {
                found.push({ requirement: named[1] ?? '', file });
                continue;
            }
            const list = options.match(
                /require(?:Capabilities)?Any:\s*\[([\s\S]*?)\]/,
            );
            assert.ok(list, `no requirement in the gate at ${file}`);
            const first = (list[1] ?? '').match(/'([^']+)'/);
            assert.ok(first, `empty requirement list at ${file}`);
            found.push({ requirement: first[1] ?? '', file });
        }

        // The second family: a check inside the page, over the resolved policy
        // rather than a capability, naming its own section.
        for (const literal of source.matchAll(/denied="([^"]+)"/g)) {
            found.push({ requirement: literal[1] ?? '', file });
        }

        // The third family: the same check, hoisted into the options object of
        // a page factory. The gate did not move out of the panel, only out of
        // the JSX, so the finder follows it rather than the copy going unused.
        for (const literal of source.matchAll(/denied:\s*'([^']+)'/g)) {
            found.push({ requirement: literal[1] ?? '', file });
        }

        // The fourth family: `SchoolAreaDenied` built directly, as the no-membership case in
        // `lib/access.ts` does, found only because the walk includes `.ts` files.
        for (const literal of source.matchAll(
            /kind:\s*'school-area-denied',\s*requirement:\s*'([^']+)'/g,
        )) {
            found.push({ requirement: literal[1] ?? '', file });
        }

        // The fifth family: a student operations tab, named to the shared gate
        // in `lib/student-operations-access.tsx`.
        for (const call of source.matchAll(
            /getStudentOperationsAccess\(\s*slug\s*,\s*'([^']+)'/g,
        )) {
            found.push({ requirement: call[1] ?? '', file });
        }
    }

    return found;
};

describe('every gate in the school panel has something to say', () => {
    const gates = gatedRequirements();

    it('finds the gates at all, so a silent zero cannot pass this file', () => {
        assert.ok(
            gates.length >= 45,
            `expected the panel to gate dozens of pages, found ${gates.length}`,
        );
    });

    it('describes every requirement a page is gated on', () => {
        const described = new Set(describedRequirements());
        const missing = gates
            .filter((gate) => !described.has(gate.requirement))
            .map((gate) => `${gate.requirement} (${gate.file})`);

        assert.deepEqual(
            missing,
            [],
            `these gates would fall back to generic copy:\n${missing.join('\n')}`,
        );
    });

    it('leaves no entry in the map that nothing gates on', () => {
        const gated = new Set(gates.map((gate) => gate.requirement));
        const unused = describedRequirements().filter(
            (requirement) => !gated.has(requirement),
        );

        assert.deepEqual(
            unused,
            [],
            `copy nothing reaches: ${unused.join(', ')}`,
        );
    });
});

describe('the denial names the permission and the way back', () => {
    it("names a pair and its level as the owner's access card draws them", () => {
        const { title, description } = describeAreaDenial('finances:view');

        assert.equal(title, 'Finanse są poza Twoim zakresem');
        assert.ok(
            description.endsWith(
                'Poproś właściciela o uprawnienie „Finanse” na poziomie „Podgląd”.',
            ),
            description,
        );
        assert.ok(
            describeAreaDenial('staff:manage').description.endsWith(
                'Poproś właściciela o uprawnienie „Kadra” na poziomie „Zarządzanie”.',
            ),
        );
    });

    it('names a switch outside the pairs by its own label', () => {
        assert.equal(
            describePermissionGrant('canTeachLessons'),
            '„Prowadzenie zajęć”',
        );
    });

    it('lists alternatives when any one of several opens the section', () => {
        const { description } = describeAreaDenial('chat:view');

        assert.ok(
            description.endsWith(
                'jedno z uprawnień: „Kursanci” na poziomie „Zarządzanie” lub „Prowadzenie zajęć”.',
            ),
            description,
        );
    });

    it('joins three with commas, not with two "lub"', () => {
        // No live denial entry has three keys any more, but the join grammar is production code,
        // so it is tested directly.
        const sentence = formatAskSentence([
            'canTeachLessons',
            'canManageAvailability',
            'canSignLessonDocumentation',
        ]);

        assert.match(sentence, /„[^”]+”, „[^”]+” lub „[^”]+”\./);
        assert.equal(sentence.match(/ lub /g)?.length, 1);
    });

    it('names the tab, section or scope the reader opened, and its permission', () => {
        const cases: [
            Parameters<typeof describeAreaDenial>[0],
            RegExp,
            Parameters<typeof formatAskSentence>[0],
        ][] = [
            [
                'section:finances',
                /^Finanse i cennik /,
                ['canViewFinances', 'canViewPricing'],
            ],
            ['tab:finances:payments', /^Płatności /, ['canViewFinances']],
            ['tab:finances:settlements', /^Wypłaty z /, ['canViewFinances']],
            [
                'tab:finances:instructors',
                /^Wypłaty instruktorów /,
                ['canViewFinances'],
            ],
            ['tab:finances:orders', /^Zamówienia usług /, ['canViewFinances']],
            [
                'section:school-calendar',
                /^Kalendarz szkoły /,
                ['canManageAvailability'],
            ],
            [
                'section:instructor-payouts',
                /^Wypłaty instruktorów wymagają wglądu w zajęcia$/,
                ['canViewLessons'],
            ],
            ['section:receivables', /^Należności /, ['canViewFinances']],
            ['section:operations-inbox', /^Skrzynka spraw /, ['canViewStaff']],
            [
                'section:document-export',
                /^Eksport dokumentów /,
                ['canViewStudents'],
            ],
            [
                'section:lesson-documentation-history',
                /^Historia zmian /,
                ['canViewLessonDocumentation'],
            ],
            [
                'section:lesson-documentation-amendments',
                /^Korekty wpisu /,
                ['canViewLessonDocumentation'],
            ],
        ];

        for (const [requirement, title, ask] of cases) {
            const denial = describeAreaDenial(requirement);
            assert.match(denial.title, title);
            assert.ok(
                denial.description.endsWith(formatAskSentence(ask)),
                `${requirement}: "${denial.description}"`,
            );
        }
    });

    it('says whom to turn to when there is no permission to name', () => {
        for (const requirement of [
            'section:operations',
            'tab:operations:school-wide',
            'scope:finances:payouts',
            'scope:finances:payouts-summary',
            'scope:finances:managerial-report',
        ] as const) {
            const { description } = describeAreaDenial(requirement);

            assert.doesNotMatch(description, /Poproś właściciela o/);
            assert.match(description, /właściciel szkoły|właściciela szkoły/);
        }
    });

    it('never sends the reader to the office, who may be the reader', () => {
        for (const requirement of describedRequirements()) {
            const { description } = describeAreaDenial(
                requirement as Parameters<typeof describeAreaDenial>[0],
            );

            assert.doesNotMatch(
                description,
                /biur|sekretariat/i,
                `${requirement}: "${description}"`,
            );
        }
    });

    it('never says 404, a status code or a capability name', () => {
        for (const requirement of describedRequirements()) {
            const { title, description } = describeAreaDenial(
                requirement as Parameters<typeof describeAreaDenial>[0],
            );
            const text = `${title} ${description}`;

            for (const leak of ['404', '403', ':view', ':manage', 'can']) {
                assert.ok(
                    !text.includes(leak),
                    `"${text}" leaks "${leak}" to the user`,
                );
            }
            assert.ok(text.endsWith('.'), `"${text}" should be a sentence`);
        }
    });
});

describe('the school calendar refusal', () => {
    it('describes closures and extra terms, not the staff schedule', () => {
        const { description } = describeAreaDenial('section:school-calendar');
        // The second sentence quotes the permission label, which says "kadry" by itself.
        const reason = description.split(' Poproś ')[0] ?? '';

        assert.match(reason, /zamknięcia i dodatkowe terminy/);
        assert.doesNotMatch(reason, /jazd|kadry|grafik/);
    });
});

describe('the pairs the denial names', () => {
    it('are the pairs and labels the backend serves to the access card', () => {
        // Literal path relative to the runner's cwd (`apps/web`).
        const source = readFileSync(
            '../backend/apps/schools/permissions.py',
            'utf8',
        );
        const pairs =
            /^WORK_PERMISSION_PAIRS = \{([\s\S]*?)^\}/m.exec(source)?.[1] ?? '';
        const pairLabels =
            /^WORK_PERMISSION_PAIR_LABELS = \{([\s\S]*?)^\}/m.exec(
                source,
            )?.[1] ?? '';
        const labels = new Map(
            [...pairLabels.matchAll(/"(\w+)": "([^"]+)"/g)].map(
                ([, pair, label]) => [pair, label],
            ),
        );
        const backend = [
            ...pairs.matchAll(/"(\w+)": \(\s*"(\w+)",\s*"(\w+)",?\s*\)/g),
        ].map(([, pair, view, manage]) => [
            labels.get(pair ?? ''),
            view,
            manage,
        ]);

        assert.equal(backend.length, 12, 'the backend pairs were not found');
        assert.deepEqual(
            PERMISSION_PAIRS.map((pair) => [...pair]),
            backend,
        );
    });
});

describe('the way on from a refusal', () => {
    const schoolSlug = 'osk';
    const instructor = buildSchoolPolicy(
        ['lessons:view', 'students:view', 'documents:view', 'exams:view'],
        INSTRUCTOR_WORK_PERMISSIONS,
        ['operations', 'lessons', 'students', 'school'],
        false,
    );

    it('sends an instructor from an operations refusal to their own lessons to confirm', () => {
        for (const requirement of [
            'section:operations-inbox',
            'tab:operations:first-lesson',
            'tab:operations:queue',
        ] as const) {
            const back = resolveDenialBack(requirement, schoolSlug, instructor);

            assert.equal(
                back?.label,
                'Moje jazdy do potwierdzenia',
                requirement,
            );
            assert.equal(
                back?.href,
                schoolRoutes.operationsTab.format({
                    schoolSlug,
                    tab: 'rozliczenia',
                }),
            );
        }
    });

    it('sends the school calendar refusal to the lesson calendar', () => {
        const back = resolveDenialBack(
            'section:school-calendar',
            schoolSlug,
            instructor,
        );

        assert.equal(back?.label, 'Kalendarz');
        assert.match(back?.href ?? '', /\/lekcje\/kalendarz$/);
    });

    it('sends the office from a finance tab to the price list and from staff editing to the team', () => {
        const office = buildSchoolPolicy(['pricing:view', 'staff:view'], {}, [
            'finances',
            'staff',
        ]);

        assert.equal(
            resolveDenialBack('tab:finances:payments', schoolSlug, office)
                ?.label,
            'Cennik kursów',
        );
        assert.equal(
            resolveDenialBack('staff:manage', schoolSlug, office)?.label,
            'Zespół',
        );
    });

    it("keeps the school centre when the area is off the reader's menu or there is no target", () => {
        const withoutOperations = buildSchoolPolicy(
            ['lessons:view'],
            INSTRUCTOR_WORK_PERMISSIONS,
            ['lessons'],
        );

        assert.equal(
            resolveDenialBack(
                'tab:operations:first-lesson',
                schoolSlug,
                withoutOperations,
            ),
            null,
        );
        assert.equal(
            resolveDenialBack('chat:view', schoolSlug, instructor),
            null,
        );
    });
});
