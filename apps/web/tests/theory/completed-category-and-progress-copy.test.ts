import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import type {
    TheoryModule,
    TheoryModuleId,
} from '@/app/(dashboard)/teoria/lib/types';
import { findNextTheoryCategory } from '@/app/(dashboard)/teoria/lib/utils';

// Literal paths relative to the runner's cwd (`apps/web`).
const quizSource = readFileSync(
    'src/app/(dashboard)/teoria/kategorie/[categoryId]/CategoryQuizClient.tsx',
    'utf8',
);
const badgesSource = readFileSync(
    'src/app/(dashboard)/teoria/components/TheoryQuestionBadges.tsx',
    'utf8',
);
const quickReviewSource = readFileSync(
    'src/app/(dashboard)/teoria/szybka-powtorka/QuickReviewQuizClient.tsx',
    'utf8',
);
const progressSource = readFileSync(
    'src/app/(dashboard)/teoria/components/ProgressCard.tsx',
    'utf8',
);

const category = (
    id: TheoryModuleId,
    completedQuestions: number,
    totalQuestions: number,
) => ({ id, name: id, completedQuestions, totalQuestions }) as TheoryModule;

describe('the next category after a finished one', () => {
    it('is the unfinished category with the lowest progress', () => {
        const next = findNextTheoryCategory(
            [
                category('road-signs-and-signals', 100, 100),
                category('right-of-way', 50, 100),
                category('speed-and-distance', 3, 10),
                category('road-rules', 40, 50),
            ],
            'road-signs-and-signals',
        );

        assert.equal(next?.id, 'speed-and-distance');
    });

    it('skips the current, finished and empty categories and keeps the catalog order on a tie', () => {
        const next = findNextTheoryCategory(
            [
                category('right-of-way', 0, 20),
                category('road-rules', 5, 5),
                category('driving-technique', 0, 0),
                category('vehicle-maintenance', 0, 30),
            ],
            'right-of-way',
        );

        assert.equal(next?.id, 'vehicle-maintenance');
    });

    it('is none when every other category is finished', () => {
        assert.equal(
            findNextTheoryCategory(
                [category('right-of-way', 2, 20), category('road-rules', 5, 5)],
                'right-of-way',
            ),
            null,
        );
    });

    it('leads the finished category screen, with the dashboard link as the outline one', () => {
        assert.match(quizSource, /Następna: \{nextCategory\.name\}/);
        assert.match(
            quizSource,
            /variant=\{nextCategory \? 'outline' : 'default'\}/,
        );
    });
});

describe('a question topic', () => {
    it('is plain text beside the badges, not a badge', () => {
        assert.match(
            badgesSource,
            /<span className="text-muted-foreground text-xs">\s*Temat: \{topic\}/,
        );
        for (const source of [quizSource, quickReviewSource]) {
            assert.match(source, /topic=\{currentQuestion\.topic\}/);
            assert.doesNotMatch(
                source,
                /<Badge[^>]*>\{currentQuestion\.topic\}/,
            );
        }
    });
});

describe('the theory progress card', () => {
    it('explains the accuracy and the mastery count, with the pass threshold from the exam facts', () => {
        assert.match(
            progressSource,
            /Odsetek rozwiązanych pytań, na które ostatnia\s+odpowiedź jest dobra\./,
        );
        assert.match(
            progressSource,
            /Mistrzostwo to dobra ostatnia odpowiedź na każde pytanie/,
        );
        assert.match(
            progressSource,
            /\{theoryExamFacts\.passScore\} z\{' '\}\s*\{theoryExamFacts\.maxScore\} pkt\./,
        );
    });
});
