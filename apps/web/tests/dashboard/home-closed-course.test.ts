import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { isClosedCourse } from '@/app/(dashboard)/moje-kursy/lib/utils';

// Literal paths relative to the runner's cwd (`apps/web`).
const courseBlockSource = readFileSync(
    'src/app/(dashboard)/strona-glowna/components/CourseBlock.tsx',
    'utf8',
);
const theoryBlockSource = readFileSync(
    'src/app/(dashboard)/strona-glowna/components/TheoryBlock.tsx',
    'utf8',
);
const closureNoteSource = readFileSync(
    'src/app/(dashboard)/moje-kursy/components/CourseClosureNote.tsx',
    'utf8',
);

describe('home screen for a closed course', () => {
    it('treats a course closed as completed or interrupted as closed', () => {
        assert.equal(
            isClosedCourse({ status: 'INACTIVE', closureReason: 'COMPLETED' }),
            true,
        );
        assert.equal(
            isClosedCourse({
                status: 'INACTIVE',
                closureReason: 'INTERRUPTED',
            }),
            true,
        );
    });

    it('does not treat a running or never-closed course as closed', () => {
        assert.equal(
            isClosedCourse({ status: 'ACTIVE', closureReason: '' }),
            false,
        );
        assert.equal(
            isClosedCourse({ status: 'INACTIVE', closureReason: '' }),
            false,
        );
    });

    it('shows the closure note and the course details before any move is computed', () => {
        const closedBranch = courseBlockSource.slice(
            courseBlockSource.indexOf('if (isClosedCourse(course))'),
            courseBlockSource.indexOf('const { move, remaining }'),
        );
        assert.match(closedBranch, /<CourseClosureNote course=\{course\} \/>/);
        assert.match(closedBranch, /myCourseRoutes\.details\.format/);
    });

    it('names the reason the school recorded, so completion and interruption read differently', () => {
        assert.match(closureNoteSource, /\{course\.closureReasonLabel\}/);
        assert.match(
            closureNoteSource,
            /Zamknięty \{formatDate\(course\.closedAt\)\}/,
        );
    });

    it('calls theory exam preparation only while a course is running', () => {
        assert.match(
            theoryBlockSource,
            /forExam\s*\?\s*'Przygotowanie do egzaminu'\s*:\s*'Przepisy ruchu drogowego'/,
        );
    });
});
