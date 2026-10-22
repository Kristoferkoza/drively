import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
    REVIEW_FILTERS_RESET,
    REVIEW_FILTER_KEYS,
} from '@/components/reviews/searchParams';
import { getAllSchoolFiltersResetPatch } from '@/components/school-search/reset-patches';
import {
    DEFAULT_SCHOOL_SEARCH_SORTING,
    schoolSearchQueryParsers,
} from '@/components/school-search/searchParams';

// Literal paths relative to the runner's cwd (`apps/web`).
const schoolsList = readFileSync(
    'src/components/school-search/results/SchoolsList.tsx',
    'utf8',
);
const reviewsPage = readFileSync(
    'src/app/(dashboard)/wyszukiwarka/szkoly/[uuid]/opinie/page.tsx',
    'utf8',
);

describe('clearing the filters that emptied a list', () => {
    it('resets every search parameter, not only the category', () => {
        const patch = getAllSchoolFiltersResetPatch();

        assert.deepEqual(
            Object.keys(patch).sort(),
            Object.keys(schoolSearchQueryParsers).sort(),
        );
        for (const [key, value] of Object.entries(patch)) {
            if (key === 'sortowanie') {
                assert.equal(value, DEFAULT_SCHOOL_SEARCH_SORTING);
            } else if (key === 'strona') {
                assert.equal(value, 0);
            } else {
                assert.equal(value, null, key);
            }
        }
    });

    it('is what the empty search results offer', () => {
        assert.match(
            schoolsList,
            /setQueryState\(\s*getAllSchoolFiltersResetPatch\(\),?\s*\)/,
        );
        assert.doesNotMatch(schoolsList, /setCategoryName\(null\)/);
    });

    it('clears exactly the review filters the page counts as active', () => {
        assert.match(
            reviewsPage,
            /hasActiveFilters=\{REVIEW_FILTER_KEYS\.some\(/,
        );
        assert.match(reviewsPage, /\bofferFilterReset\b/);
        assert.deepEqual(
            Object.keys(REVIEW_FILTERS_RESET)
                .filter((key) => key !== 'strona')
                .sort(),
            [...REVIEW_FILTER_KEYS].sort(),
        );
        assert.ok(
            Object.values(REVIEW_FILTERS_RESET).every(
                (value) => value === null,
            ),
        );
    });

    it('keeps the review order out of the filters, since it hides nothing', () => {
        assert.ok(!(REVIEW_FILTER_KEYS as string[]).includes('sortowanie'));
    });
});
