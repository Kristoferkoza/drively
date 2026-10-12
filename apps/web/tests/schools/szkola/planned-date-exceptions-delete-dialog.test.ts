import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const SOURCE = readFileSync(
    'src/app/(dashboard)/szkoly/[slug]/szkola/moj-grafik/components/date-exceptions/PlannedDateExceptionsList.tsx',
    'utf8',
);
const dialog = SOURCE.slice(SOURCE.indexOf('<ConfirmDialog'));
const lessonList = dialog.slice(dialog.indexOf('conflictingLessons.map'));

describe('deleting a leave day or an extra term', () => {
    it('asks with a destructive confirmation', () => {
        assert.match(dialog, /variant="destructive"/);
    });

    it('titles a blocked deletion and links every blocking lesson', () => {
        assert.match(
            dialog,
            /hasLessonConflicts\s*\?\s*'Nie można usunąć terminu'/,
        );
        assert.match(
            lessonList,
            /^conflictingLessons\.map\(\s*\(lesson\) => \(\s*<Link/,
        );
        assert.match(lessonList, /href=\{getConflictLessonHref\(/);
    });

    it('tells a reader without lesson management that the office moves the lesson', () => {
        assert.match(
            dialog,
            /canManageLessons\s*\?\s*'Najpierw przełóż[^']*'\s*:\s*VACATION_CONFLICT_OWNER_NOTE/,
        );
    });
});
