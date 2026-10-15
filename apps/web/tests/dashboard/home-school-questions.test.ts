import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import {
    buildAskSchoolHref,
    getNextCourseOffer,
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
    it('names extra lessons and the other categories to a graduate, without the one finished', () => {
        assert.deepEqual(getNextCourseOffer(course({})), [
            'jazdy doszkalające',
            'kategoria A (Motocykle)',
            'kategoria C',
        ]);
    });

    it('offers nothing to an interrupted or running course', () => {
        assert.deepEqual(
            getNextCourseOffer(course({ closureReason: 'INTERRUPTED' })),
            [],
        );
        assert.deepEqual(
            getNextCourseOffer(course({ status: 'ACTIVE', closureReason: '' })),
            [],
        );
    });

    it('opens this course chat with the question ready to send', () => {
        assert.equal(
            buildAskSchoolHref(
                '22222222-2222-4222-8222-222222222222',
                'Dzień dobry, chcę zapytać o kolejny kurs.',
            ),
            `/moje-kursy/22222222-2222-4222-8222-222222222222/wiadomosci?wiadomosc=${encodeURIComponent(
                'Dzień dobry, chcę zapytać o kolejny kurs.',
            )}`,
        );
    });

    it('asks once about the next course, above the review request', () => {
        const closedBranch = courseBlockSource.slice(
            courseBlockSource.indexOf('if (isClosedCourse(course))'),
            courseBlockSource.indexOf('const { move, remaining, decision }'),
        );
        const nextStep = closedBranch.indexOf('Co dalej w tej szkole');
        assert.ok(nextStep > 0);
        assert.ok(nextStep < closedBranch.indexOf('Jak oceniasz kurs?'));
        assert.ok(nextStep < closedBranch.indexOf('Twoja opinia o kursie'));
        assert.equal(closedBranch.match(/Zapytaj o kolejny kurs/g)?.length, 1);
        assert.match(
            closedBranch,
            /buildAskSchoolHref\(\s*course\.uuid,\s*NEXT_COURSE_QUESTION,?\s*\)/,
        );
        assert.doesNotMatch(closedBranch, /Zapytaj szkołę|\.map\(/);
        assert.doesNotMatch(closedBranch, /cena|zł|Kup|Zamów/i);
        // "Otwórz kurs" stays the card's only primary action.
        assert.match(closedBranch, /submitVariant="outline"/);
    });

    it('puts the prepared question into the first composer only', () => {
        assert.match(
            chatPanelSource,
            /initialBody=\{composerKey === 0 \? initialMessage : ''\}/,
        );
    });
});
