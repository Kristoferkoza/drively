import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

/**
 * QA-WEB-013: closing a lesson from the school panel cannot be undone from
 * that screen, the same rule the mobile app already states in its
 * confirmation ("Godziny praktyki zostaną zaliczone kursantowi ... Tego nie
 * cofniesz z aplikacji", apps/mobile/src/features/lessons/LessonCloseCard.tsx).
 * The panel's dialog used to talk only about note visibility and never named
 * the effect or the fact that the action is final
 * (docs/features/school-lessons.md, "Potwierdzenie zamknięcia").
 */
const COMPONENTS_DIR = join(
    process.cwd(),
    'src',
    'app',
    '(dashboard)',
    'szkoly',
    '[slug]',
    'lekcje',
    'nadchodzace',
    'components',
);

const read = (file: string): string =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- Fixed component directory, not a user-supplied path.
    readFileSync(join(COMPONENTS_DIR, file), 'utf8');

describe('lesson outcome confirmation names the effect and that it is final', () => {
    it('CompleteLessonButton names the credited hours and irreversibility', () => {
        const source = read('CompleteLessonButton.tsx');

        assert.match(source, /Godziny praktyki zostaną zaliczone kursantowi/);
        assert.match(source, /Tego nie cofniesz z panelu/);
    });

    it('NoShowLessonButton names the outcome and irreversibility', () => {
        const source = read('NoShowLessonButton.tsx');

        assert.match(
            source,
            /Jazda zostanie zamknięta jako nieodbyta z winy kursanta/,
        );
        assert.match(source, /Tego nie cofniesz z panelu/);
    });
});
