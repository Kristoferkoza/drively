import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

/**
 * Closing a lesson cannot be undone from the panel, and its confirmation says so, as the
 * mobile one does (docs/features/school-lessons.md, "Potwierdzenie zamknięcia").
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
