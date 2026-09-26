import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

import {
    getMistakesQuizHeading,
    getNextFeedbackQuestions,
    getPracticeProgressLabel,
} from '@/app/(dashboard)/teoria/hooks/theory-practice-flow-state';
import { getExamStartLabel } from '@/app/(dashboard)/teoria/lib/exam-start';

// Literal path relative to the runner's cwd (`apps/web`).
const THEORY_DIR = 'src/app/(dashboard)/teoria';

const sourceFiles = (directory: string): string[] =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- Walks the theory route, a repo-local tree.
    readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(directory, entry.name);
        if (entry.isDirectory()) return sourceFiles(full);
        return /\.tsx?$/.test(entry.name) ? [full] : [];
    });

describe('mistakes quiz heading', () => {
    it('drops with the question counter after a correct answer', () => {
        const questions = [
            { sourceQuestionId: 'q1' },
            { sourceQuestionId: 'q2' },
            { sourceQuestionId: 'q3' },
        ];
        assert.equal(
            getMistakesQuizHeading(questions.length),
            'Quiz z błędów (3)',
        );

        const next = getNextFeedbackQuestions({
            questions,
            currentIndex: 0,
            currentQuestion: questions[0],
            result: { isCorrect: true },
            shouldRemoveQuestion: (result) => result.isCorrect,
        });

        assert.equal(
            getMistakesQuizHeading(next.questions.length),
            'Quiz z błędów (2)',
        );
        assert.equal(
            getPracticeProgressLabel({
                currentQuestion: next.questions[next.currentIndex],
                currentIndex: next.currentIndex,
                totalQuestions: next.questions.length,
            }),
            '1 z 2',
        );
    });

    it('drops the count once the last mistake is resolved', () => {
        assert.equal(getMistakesQuizHeading(0), 'Quiz z błędów');
    });
});

describe('exam start control', () => {
    it('says the daily limit is used up when the backend refuses a session', () => {
        assert.equal(getExamStartLabel(false), 'Limit na dziś wykorzystany');
        assert.equal(getExamStartLabel(true), 'Rozpocznij egzamin');
    });

    it('is the one place in the theory route that names the start', () => {
        const owners = sourceFiles(THEORY_DIR).filter((file) =>
            // eslint-disable-next-line security/detect-non-literal-fs-filename -- The path comes from `sourceFiles` above.
            readFileSync(file, 'utf8').includes('Rozpocznij egzamin'),
        );

        assert.deepEqual(
            owners.map((file) => path.basename(file)),
            ['exam-start.ts'],
        );
    });

    it('reads canCreateExamSession wherever the start is offered', () => {
        for (const file of [
            'components/TheoryExamAttemptsSection.tsx',
            'components/TheoryExamHeroCard.tsx',
            'twoje-bledy/MistakesQuizClient.tsx',
        ]) {
            // eslint-disable-next-line security/detect-non-literal-fs-filename -- A fixed list of route files.
            const source = readFileSync(path.join(THEORY_DIR, file), 'utf8');
            assert.match(
                source,
                /<ExamStartButton[^>]*canCreateExamSession=\{/,
                file,
            );
        }
    });
});
