import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import {
    ACCOUNT_PROMISE,
    EXAM_FORMAT,
    theoryExamFacts,
} from '@/lib/theory-exam-facts';

const PLACES = [
    'src/app/(public)/egzamin-teoretyczny/components/PublicTheoryExamHeroSection.tsx',
    'src/app/(public)/egzamin-teoretyczny/components/TheoryExamFinalCtaSection.tsx',
    'src/app/(public)/egzamin-teoretyczny/start/components/GuestExamLimitState.tsx',
    'src/app/(landing)/components/CTASection.tsx',
    'src/app/(landing)/components/HeroSection.tsx',
    'src/app/(landing)/components/FeaturesSection.tsx',
    'src/app/(auth)/rejestracja/page.tsx',
];

// Literal paths relative to the runner's cwd (`apps/web`).
const PUBLIC_DIRS = [
    'src/app/(auth)',
    'src/app/(landing)',
    'src/app/(public)/egzamin-teoretyczny',
];

// Each one promised something the product does not do: a full question bank for
// an account, plans in the pilot, an exam copied exactly, a passed exam, synced
// calendars, a statistic with no source.
const BROKEN_PROMISE =
    /pełnej bazy pytań|odblokować pełną teorię|planu z kolejnymi funkcjami|identyczn|formalnością|synchronizuj|Większość kursantów|karty kredytowej/i;

const publicSources = () =>
    PUBLIC_DIRS.flatMap((dir) =>
        readdirSync(dir, { recursive: true, encoding: 'utf8' })
            .filter((file) => /\.tsx?$/.test(file))
            .map((file) => join(dir, file)),
    );

describe('public pages make one promise about the account', () => {
    it("is the owner's sentence", () => {
        assert.equal(
            ACCOUNT_PROMISE,
            'Konto zapisuje Twoje wyniki, pełną naukę teorii otwiera Twoja szkoła.',
        );
    });

    it('every place that promised something reads that sentence and nothing else', () => {
        for (const place of PLACES) {
            const source = readFileSync(place, 'utf8');
            assert.match(source, /ACCOUNT_PROMISE/, place);
            assert.doesNotMatch(
                source,
                /odblokowuje pełną naukę|Bezpłatny dostęp do teorii|Pełna baza pytań|resztę odblokujesz/,
                place,
            );
        }
    });

    it('no public page, sign-in or sign-up promises what the product does not do', () => {
        const offenders = publicSources().filter((file) =>
            BROKEN_PROMISE.test(readFileSync(file, 'utf8')),
        );
        assert.deepEqual(offenders, []);
    });

    it('states the exam format with the numbers the exam uses', () => {
        assert.ok(
            EXAM_FORMAT.includes(
                `${theoryExamFacts.totalQuestions} pytania, ${theoryExamFacts.timeLimitMinutes} minut`,
            ),
            EXAM_FORMAT,
        );
    });
});
