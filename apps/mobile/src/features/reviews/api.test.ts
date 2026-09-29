import { saveTokens } from '@/lib/auth/storage';
import { mockFetchJson, parseFixture } from '@/test';

import { fetchSchoolReviews, reviewSchema, reviewSummarySchema } from './api';

const RAW_REVIEW = {
    uuid: 'r-1',
    authorName: 'Jan K.',
    authorAvatarUrl: null,
    category: 'B',
    categoryName: 'Prawo jazdy kat. B',
    rating: 5,
    date: '2026-06-01',
    comment: 'Świetna szkoła',
    status: 'PUBLIC',
    statusLabel: 'Publiczna',
};

const RAW_SUMMARY = {
    averageRating: 4.6,
    allCount: 12,
    publicCount: 10,
    hiddenCount: 1,
    pendingCount: 1,
    ratingCounts: [
        { rating: 5, count: 8 },
        { rating: 4, count: 3 },
    ],
    categoryCounts: [{ code: 'B', name: 'kat. B', count: 12 }],
};

describe('reviewSchema / reviewSummarySchema', () => {
    it('parses a review with a null avatar', () => {
        const review = parseFixture(reviewSchema, RAW_REVIEW);
        expect(review.rating).toBe(5);
        expect(review.authorAvatarUrl).toBeNull();
        expect(review.status).toBe('PUBLIC');
    });

    it('parses the summary with rating and category breakdowns', () => {
        const summary = parseFixture(reviewSummarySchema, RAW_SUMMARY);
        expect(summary.averageRating).toBe(4.6);
        expect(summary.ratingCounts).toHaveLength(2);
        expect(summary.categoryCounts[0]?.code).toBe('B');
    });
});

describe('fetchSchoolReviews', () => {
    it('fetches the reviews list and summary for a school uuid', async () => {
        await saveTokens('access-1', 'refresh-1');
        const fetchMock = mockFetchJson({
            items: [RAW_REVIEW],
            totalCount: 12,
            summary: RAW_SUMMARY,
        });

        const result = await fetchSchoolReviews('s-1');

        expect(fetchMock.mock.calls[0]?.[0]).toContain(
            '/api/v1/schools/memberships/s-1/reviews/',
        );
        expect(result.items).toHaveLength(1);
        expect(result.summary.allCount).toBe(12);
    });
});
