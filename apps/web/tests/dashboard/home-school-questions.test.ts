import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import {
    buildAskSchoolHref,
    getSchoolQuestions,
} from '@/app/(dashboard)/moje-kursy/lib/utils';

// Literal paths relative to the runner's cwd (`apps/web`).
const courseBlockSource = readFileSync(
    'src/app/(dashboard)/strona-glowna/components/CourseBlock.tsx',
    'utf8',
);
const chatPanelSource = readFileSync(
    'src/app/(dashboard)/moje-kursy/[uuid]/wiadomosci/CourseChatPanel.tsx',
    'utf8',
);

const course = (overrides: Partial<MyCourse>): MyCourse =>
    ({
        status: 'INACTIVE',
        closureReason: 'COMPLETED',
        category: 'B',
        schoolOfferCategories: [
            { code: 'A', name: 'Motocykle' },
            { code: 'B', name: 'Samochody osobowe' },
            { code: 'C', name: 'C' },
        ],
        ...overrides,
    }) as MyCourse;

describe('what comes next in the school', () => {
    it('offers a graduate extra lessons and the other categories, without the one finished', () => {
        assert.deepEqual(
            getSchoolQuestions(course({})).map((question) => question.label),
            ['Jazdy doszkalające', 'Kategoria A: Motocykle', 'Kategoria C'],
        );
    });

    it('offers nothing to an interrupted or running course', () => {
        assert.deepEqual(
            getSchoolQuestions(course({ closureReason: 'INTERRUPTED' })),
            [],
        );
        assert.deepEqual(
            getSchoolQuestions(course({ status: 'ACTIVE', closureReason: '' })),
            [],
        );
    });

    it('opens this course chat with the question ready to send', () => {
        const [, categoryA] = getSchoolQuestions(course({}));
        assert.ok(categoryA);

        assert.equal(
            buildAskSchoolHref(
                '22222222-2222-4222-8222-222222222222',
                categoryA.message,
            ),
            `/moje-kursy/22222222-2222-4222-8222-222222222222/wiadomosci?wiadomosc=${encodeURIComponent(
                'Dzień dobry, chcę zapytać o kurs na kategorię A.',
            )}`,
        );
    });

    it('renders the questions in the closed course block with an ask button each', () => {
        const closedBranch = courseBlockSource.slice(
            courseBlockSource.indexOf('if (isClosedCourse(course))'),
            courseBlockSource.indexOf('const { move, remaining }'),
        );
        assert.match(closedBranch, /Co dalej w tej szkole/);
        assert.match(
            closedBranch,
            /buildAskSchoolHref\(\s*course\.uuid,\s*question\.message,?\s*\)/,
        );
        assert.match(closedBranch, /Zapytaj szkołę/);
        assert.doesNotMatch(closedBranch, /cena|zł|Kup|Zamów/i);
    });

    it('puts the prepared question into the first composer only', () => {
        assert.match(
            chatPanelSource,
            /initialBody=\{composerKey === 0 \? initialMessage : ''\}/,
        );
    });
});
