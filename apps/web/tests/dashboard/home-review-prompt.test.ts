import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import { shouldAskForReview } from '@/app/(dashboard)/moje-kursy/lib/utils';
import { getReviewStatusLabel } from '@/lib/status/reviews';

// Literal paths relative to the runner's cwd (`apps/web`).
const courseBlockSource = readFileSync(
    'src/app/(dashboard)/strona-glowna/components/CourseBlock.tsx',
    'utf8',
);
const reviewFormSource = readFileSync(
    'src/app/(dashboard)/moje-kursy/components/CourseReviewForm.tsx',
    'utf8',
);

const course = (overrides: Partial<MyCourse>): MyCourse =>
    ({
        status: 'INACTIVE',
        closureReason: 'COMPLETED',
        review: null,
        exams: [],
        ...overrides,
    }) as MyCourse;

describe('review prompt on the home screen', () => {
    it('asks every closed course without a review, whatever the reason or the exam result', () => {
        for (const closureReason of ['COMPLETED', 'INTERRUPTED']) {
            assert.equal(shouldAskForReview(course({ closureReason })), true);
        }
        assert.equal(
            shouldAskForReview(
                course({
                    exams: [
                        { status: 'FAILED' },
                    ] as unknown as MyCourse['exams'],
                }),
            ),
            true,
        );
    });

    it('does not ask a running course or one already reviewed', () => {
        assert.equal(
            shouldAskForReview(course({ status: 'ACTIVE', closureReason: '' })),
            false,
        );
        assert.equal(
            shouldAskForReview(
                course({ review: { rating: 5 } as MyCourse['review'] }),
            ),
            false,
        );
    });

    it('puts the star rating form in the closed course block', () => {
        const closedBranch = courseBlockSource.slice(
            courseBlockSource.indexOf('if (isClosedCourse(course))'),
            courseBlockSource.indexOf('const { move, remaining }'),
        );
        assert.match(
            closedBranch,
            /shouldAskForReview\(course\) && \([\s\S]*?<CourseReviewForm/,
        );
    });

    it('says who reads the review and promises no school profile', () => {
        assert.match(reviewFormSource, /Opinię zobaczy szkoła w swoim panelu/);
        assert.match(reviewFormSource, /po uruchomieniu wyszukiwarki szkół/);
        assert.doesNotMatch(reviewFormSource, /profil\w* szkoły/i);
        assert.equal(getReviewStatusLabel('PUBLIC', 'course'), 'Dodana');
        assert.match(reviewFormSource, /label="Komentarz \(opcjonalnie\)"/);
    });
});
