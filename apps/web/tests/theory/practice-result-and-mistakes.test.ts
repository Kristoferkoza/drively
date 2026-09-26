import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { getTheoryPracticeSummary } from '@/app/(dashboard)/teoria/components/practice-result-summary/summary-helpers';
import { getMistakesQuizHeading } from '@/app/(dashboard)/teoria/hooks/theory-practice-flow-state';

const quickReviewSource = readFileSync(
    'src/app/(dashboard)/teoria/szybka-powtorka/QuickReviewQuizClient.tsx',
    'utf8',
);
const actionsSource = readFileSync(
    'src/app/(dashboard)/teoria/components/practice-result-summary/TheoryPracticeResultActions.tsx',
    'utf8',
);
const mistakesPageSource = readFileSync(
    'src/app/(dashboard)/teoria/twoje-bledy/page.tsx',
    'utf8',
);

const item = (isCorrect: boolean) =>
    ({ result: { isCorrect } }) as Parameters<
        typeof getTheoryPracticeSummary
    >[0][number];

describe('mistakes quiz heading when the quiz is trimmed', () => {
    it('says how many mistakes the quiz covers out of all of them', () => {
        assert.equal(getMistakesQuizHeading(50, 1), 'Quiz z błędów (50 z 51)');
        assert.equal(getMistakesQuizHeading(49, 1), 'Quiz z błędów (49 z 50)');
    });

    it('keeps the plain count when nothing was left out', () => {
        assert.equal(getMistakesQuizHeading(12), 'Quiz z błędów (12)');
        assert.equal(getMistakesQuizHeading(0, 3), 'Quiz z błędów');
    });

    it('counts the left-out mistakes from the full summary count', () => {
        assert.match(mistakesPageSource, /getTheorySummary\(/);
        assert.match(
            mistakesPageSource,
            /summary\.mistakesCount - mistakes\.length/,
        );
    });
});

describe('quick review result', () => {
    it('is not called an exam', () => {
        assert.match(quickReviewSource, /modeLabel="Szybka powtórka"/);
        assert.doesNotMatch(quickReviewSource, /egzamin"/i);
    });

    it('offers to fix the mistakes only when there are wrong answers', () => {
        assert.equal(
            getTheoryPracticeSummary([item(true), item(false)]).hasMistakes,
            true,
        );
        assert.equal(
            getTheoryPracticeSummary([item(true), item(true)]).hasMistakes,
            false,
        );
        assert.match(
            actionsSource,
            /fixMistakesHref && \([\s\S]*?Popraw błędy/,
        );
        assert.match(quickReviewSource, /theoryRoutes\.mistakes\.format\(\)/);
    });
});
