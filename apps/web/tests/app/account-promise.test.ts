import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { ACCOUNT_PROMISE } from '@/lib/theory-exam-facts';

const PLACES = [
    'src/app/(public)/egzamin-teoretyczny/components/PublicTheoryExamHeroSection.tsx',
    'src/app/(public)/egzamin-teoretyczny/components/TheoryExamFinalCtaSection.tsx',
    'src/app/(landing)/components/CTASection.tsx',
    'src/app/(landing)/components/HeroSection.tsx',
    'src/app/(landing)/components/FeaturesSection.tsx',
];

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
});
