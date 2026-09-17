import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import { buildSchoolRecommendation } from '@/app/(dashboard)/moje-kursy/lib/utils';

// Literal paths relative to the runner's cwd (`apps/web`).
const buttonSource = readFileSync(
    'src/app/(dashboard)/moje-kursy/components/ShareSchoolButton.tsx',
    'utf8',
);
const courseBlockSource = readFileSync(
    'src/app/(dashboard)/strona-glowna/components/CourseBlock.tsx',
    'utf8',
);

const course = (school: Partial<MyCourse['school']>): MyCourse =>
    ({
        school: { name: 'OSK Autowera', city: 'Warszawa', ...school },
    }) as MyCourse;

describe('recommending the school', () => {
    it('names the school, the city and whatever contact the school published', () => {
        assert.equal(
            buildSchoolRecommendation(
                course({
                    phone: '+48 600 100 200',
                    website: 'https://autowera.example',
                }),
            ),
            'Polecam szkołę jazdy OSK Autowera (Warszawa). Telefon: +48 600 100 200. Strona: https://autowera.example.',
        );
    });

    it('leaves out contact the school does not have', () => {
        assert.equal(
            buildSchoolRecommendation(course({})),
            'Polecam szkołę jazdy OSK Autowera (Warszawa).',
        );
    });

    it('says nothing about the learner and carries no tracking code', () => {
        const text = buildSchoolRecommendation(
            course({ phone: '+48 600 100 200' }),
        );

        assert.doesNotMatch(text, /kursant|imi|polecaj|kod|drively/i);
    });

    it('shares through the system sheet and falls back to the clipboard', () => {
        assert.match(buttonSource, /typeof navigator\.share === 'function'/);
        assert.match(
            buttonSource,
            /navigator\.share\(\{ title: schoolName, text \}\)/,
        );
        assert.match(buttonSource, /navigator\.clipboard\.writeText\(text\)/);
        assert.match(
            buttonSource,
            /toast\.success\('Tekst polecenia skopiowany/,
        );
        assert.match(buttonSource, /AbortError/);
    });

    it('stands in the closed course block next to what the school offers', () => {
        const closedBranch = courseBlockSource.slice(
            courseBlockSource.indexOf('if (isClosedCourse(course))'),
            courseBlockSource.indexOf('const { move, remaining }'),
        );
        assert.match(closedBranch, /<ShareSchoolButton/);
        assert.match(closedBranch, /buildSchoolRecommendation\(course\)/);
    });
});
