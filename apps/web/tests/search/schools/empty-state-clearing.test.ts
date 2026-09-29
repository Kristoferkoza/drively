import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { getAllSchoolFiltersResetPatch } from '@/components/school-search/reset-patches';
import {
    DEFAULT_SCHOOL_SEARCH_SORTING,
    schoolSearchQueryParsers,
} from '@/components/school-search/searchParams';

import { PUBLIC_REVIEW_FILTERS_RESET } from '@/app/(dashboard)/wyszukiwarka/szkoly/[uuid]/opinie/lib/constants';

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
        const counted = /hasActiveFilters=\{Boolean\(([^)]*)\)\}/
            .exec(reviewsPage)?.[1]
            ?.split('||')
            .map((name) => name.trim())
            .sort();

        assert.deepEqual(
            Object.keys(PUBLIC_REVIEW_FILTERS_RESET)
                .filter((key) => key !== 'strona')
                .sort(),
            counted,
        );
        assert.ok(
            Object.values(PUBLIC_REVIEW_FILTERS_RESET).every(
                (value) => value === null,
            ),
        );
    });
});
