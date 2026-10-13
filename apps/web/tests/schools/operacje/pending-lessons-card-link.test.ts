import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

// Literal path relative to the runner's cwd (`apps/web`).
const cardSource = readFileSync(
    'src/app/(dashboard)/szkoly/[slug]/operacje/components/MyPendingLessonsCard.tsx',
    'utf8',
);

describe('lessons waiting to be settled', () => {
    it('open the tab where the lesson is settled, not the learner lessons', () => {
        assert.match(
            cardSource,
            /const settlementHref = schoolRoutes\.lessonTab\.format\(\{\s*schoolSlug,\s*tab: 'rozliczenia',/,
        );
        assert.match(cardSource, /href=\{settlementHref\}/);
        assert.doesNotMatch(cardSource, /schoolRoutes\.studentTab/);
    });
});

describe('the confirmation list of someone who sees only their own lessons', () => {
    it('tells them they have no overdue lessons', () => {
        assert.match(
            cardSource,
            /ownOnly \? 'Nie masz zaległych jazd' : 'Brak zaległych jazd'/,
        );
    });
});

describe('a lesson waiting on the card', () => {
    it('is closed right there, with the dialogs of the lesson menu', () => {
        assert.match(cardSource, /<CompleteLessonButton\b/);
        assert.match(cardSource, /<NoShowLessonButton\b/);
        // No hint sending the reader to another list instead.
        assert.doesNotMatch(cardSource, /Nazwisko otwiera listę/);
    });

    it('offers each outcome only when the backend says this reader may record it', () => {
        assert.match(
            cardSource,
            /\{lesson\.canComplete && \(\s*<CompleteLessonButton/,
        );
        assert.match(
            cardSource,
            /\{lesson\.canMarkNoShow && \(\s*<NoShowLessonButton/,
        );
    });
});
