import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { describe, it } from 'node:test';

const SCHOOL_DIR = 'src/app/(dashboard)/szkoly';
const STUDENT_CARDS_DIR = `${SCHOOL_DIR}/[slug]/kursanci/components`;
const PRINT_SECTION = 'src/components/print/PrintSection.tsx';

// The files under `dir` matching the pattern; `:(literal)` keeps `[slug]` from
// reading as a glob.
const filesMatching = (pattern: string, dir: string): string[] => {
    try {
        return execFileSync(
            'git',
            ['grep', '-l', '-E', pattern, '--', `:(literal)${dir}`],
            { encoding: 'utf8' },
        )
            .split(/\r?\n/)
            .filter(Boolean);
    } catch (error) {
        // `git grep` exits 1 when nothing matches, which is the answer here.
        if ((error as { status?: number }).status === 1) return [];
        throw error;
    }
};

describe('the web app keeps one heading scale', () => {
    it('renders every heading outside a print document through Heading', () => {
        // Bare h3 tags sized 16 px sat above 18 px card titles in the
        // instructor's schedule, and nothing pointed them at the scale.
        const literal = filesMatching('<h[1-6]([[:space:]]|>|$)', 'src');
        assert.deepEqual(
            literal.filter(
                (file) =>
                    !file.endsWith('Document.tsx') && file !== PRINT_SECTION,
            ),
            [],
        );
    });
});

describe('the school panel keeps one heading scale', () => {
    it('leaves the one main landmark to the dashboard layout', () => {
        assert.deepEqual(
            filesMatching('<main([[:space:]]|>|$)', SCHOOL_DIR),
            [],
        );
    });

    it('titles the student card sections at one size', () => {
        // The summary card's title is visually hidden, so it sets no size.
        const cardTitles = filesMatching('<CardTitle', STUDENT_CARDS_DIR)
            .map((file) => path.posix.basename(file))
            .filter((name) => /^Student.*Card\.tsx$/.test(name));
        assert.deepEqual(cardTitles, ['StudentDetailsSummaryCard.tsx']);
    });
});
