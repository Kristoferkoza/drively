import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import { getCourseReviewView } from '@/app/(dashboard)/moje-kursy/lib/utils';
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
const overviewSource = readFileSync(
    'src/app/(dashboard)/moje-kursy/[uuid]/page.tsx',
    'utf8',
);
const examsSource = readFileSync(
    'src/app/(dashboard)/moje-kursy/[uuid]/egzaminy/page.tsx',
    'utf8',
);
const reviewCardSource = readFileSync(
    'src/app/(dashboard)/moje-kursy/components/CourseReviewCard.tsx',
    'utf8',
);

const course = (overrides: Partial<MyCourse>): MyCourse =>
    ({
        status: 'INACTIVE',
        closureReason: 'COMPLETED',
        review: null,
        exams: [],
        progress: { practice: { done: 0 } },
        ...overrides,
    }) as MyCourse;

const review = { uuid: 'r-1', rating: 5 } as MyCourse['review'];

describe('course review: one rule for every screen', () => {
    it('asks every closed course without a review, whatever the reason or the exam result', () => {
        for (const closureReason of ['COMPLETED', 'INTERRUPTED']) {
            assert.deepEqual(getCourseReviewView(course({ closureReason })), {
                kind: 'ask',
            });
        }
        assert.deepEqual(
            getCourseReviewView(
                course({
                    exams: [
                        { status: 'FAILED' },
                    ] as unknown as MyCourse['exams'],
                }),
            ),
            { kind: 'ask' },
        );
    });

    it('does not ask a running course, even after its first lessons', () => {
        assert.equal(
            getCourseReviewView(
                course({
                    status: 'ACTIVE',
                    closureReason: '',
                    progress: {
                        practice: { done: 12 },
                    } as unknown as MyCourse['progress'],
                }),
            ),
            null,
        );
    });

    it('keeps a sent review visible instead of asking again', () => {
        assert.deepEqual(getCourseReviewView(course({ review })), {
            kind: 'preview',
            review,
        });
    });

    it('shows the form or the preview in the closed course block on the home screen', () => {
        const closedBranch = courseBlockSource.slice(
            courseBlockSource.indexOf('if (isClosedCourse(course))'),
            courseBlockSource.indexOf('const { move, remaining }'),
        );
        assert.match(
            closedBranch,
            /reviewView\?\.kind === 'ask' && \([\s\S]*?<CourseReviewForm/,
        );
        assert.match(
            closedBranch,
            /reviewView\?\.kind === 'preview' && \([\s\S]*?<CourseReviewPreview/,
        );
    });

    it('keeps the review in the course overview and out of the exams tab', () => {
        assert.match(overviewSource, /<CourseReviewCard/);
        assert.doesNotMatch(examsSource, /CourseReview/);
        assert.match(reviewCardSource, /getCourseReviewView\(course\)/);
        assert.doesNotMatch(reviewCardSource, /progress\.practice/);
    });

    it('says who reads the review and that it cannot be changed later', () => {
        assert.match(reviewFormSource, /Opinię zobaczy szkoła w swoim panelu/);
        assert.match(reviewFormSource, /po uruchomieniu wyszukiwarki szkół/);
        assert.doesNotMatch(reviewFormSource, /profil\w* szkoły/i);
        assert.match(
            reviewFormSource,
            /nie da się jej\s+już zmienić ani wycofać/,
        );
        assert.equal(getReviewStatusLabel('PUBLIC', 'course'), 'Dodana');
        assert.match(reviewFormSource, /label="Komentarz \(opcjonalnie\)"/);
    });
});
