import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import {
    describeAreaDenial,
    describedRequirements,
    formatAskSentence,
} from '@/app/(dashboard)/szkoly/[slug]/shared/lib/area-denial';

const PANEL = join(
    process.cwd(),
    'src',
    'app',
    '(dashboard)',
    'szkoly',
    '[slug]',
);

const walk = (dir: string): string[] =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- Walks the panel tree under `src`, never a user-supplied path.
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = join(dir, entry.name);
        return entry.isDirectory() ? walk(full) : [full];
    });

/**
 * Every requirement the panel actually gates on.
 *
 * Read out of the source rather than listed here, because a list would be the
 * thing that goes stale: adding a page with a new capability and forgetting the
 * copy is exactly how 42 sections ended up answering "Nie znaleziono strony".
 */
const gatedRequirements = (): { requirement: string; file: string }[] => {
    const found: { requirement: string; file: string }[] = [];

    for (const file of walk(PANEL)) {
        if (!file.endsWith('.tsx') && !file.endsWith('.ts')) continue;
        // eslint-disable-next-line security/detect-non-literal-fs-filename -- The path comes from `walk` above, not from input.
        const source = readFileSync(file, 'utf8');

        for (const call of source.matchAll(
            /getSchoolAccessOrForbidden\(\s*slug\s*,\s*\{([\s\S]*?)\}\s*\)/g,
        )) {
            const options = call[1];
            const named = options.match(/denyAs:\s*'([^']+)'/);
            if (named) {
                found.push({ requirement: named[1], file });
                continue;
            }
            const list = options.match(
                /require(?:Capabilities)?Any:\s*\[([\s\S]*?)\]/,
            );
            assert.ok(list, `no requirement in the gate at ${file}`);
            const first = list[1].match(/'([^']+)'/);
            assert.ok(first, `empty requirement list at ${file}`);
            found.push({ requirement: first[1], file });
        }

        // The second family: a check inside the page, over the resolved policy
        // rather than a capability, naming its own section.
        for (const literal of source.matchAll(/denied="([^"]+)"/g)) {
            found.push({ requirement: literal[1], file });
        }

        // The third family: the same check, hoisted into the options object of
        // a page factory. The gate did not move out of the panel, only out of
        // the JSX, so the finder follows it rather than the copy going unused.
        for (const literal of source.matchAll(/denied:\s*'([^']+)'/g)) {
            found.push({ requirement: literal[1], file });
        }

        // The fourth family: `SchoolAreaDenied` built directly rather than
        // through `getSchoolAccessOrForbidden`'s options, the way the
        // no-membership case in `lib/access.ts` does. Widening the walk to
        // `.ts` files is what makes this one findable at all.
        for (const literal of source.matchAll(
            /kind:\s*'school-area-denied',\s*requirement:\s*'([^']+)'/g,
        )) {
            found.push({ requirement: literal[1], file });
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
    it('reads the label the owner sees on the staff screen', () => {
        const { title, description } = describeAreaDenial('finances:view');

        assert.equal(title, 'Finanse są poza Twoim zakresem');
        assert.match(description, /Poproś właściciela o uprawnienie „[^”]+”\./);
    });

    it('lists alternatives when any one of several opens the section', () => {
        const { description } = describeAreaDenial('chat:view');

        assert.match(description, /jedno z uprawnień: „[^”]+” lub „[^”]+”\./);
    });

    it('joins three with commas, not with two "lub"', () => {
        // QA-DESIGN-031 dropped section:analytics to two keys, so no live
        // denial entry has three any more; the join grammar is still real
        // production code, tested directly instead of through the registry.
        const sentence = formatAskSentence([
            'canViewStudents',
            'canViewFinances',
            'canViewReviews',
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
