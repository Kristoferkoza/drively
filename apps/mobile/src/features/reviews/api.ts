import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';
import { withListLimit } from '@/lib/listPage';

// One school review, mirroring the backend SchoolReviewSerializer.
// authorAvatarUrl is nullable ('' is coerced to null server-side); comment is a
// blank-able TextField (''); status is exactly PENDING/PUBLIC/HIDDEN.
export const reviewSchema = z.object({
    uuid: z.string(),
    authorName: z.string(),
    authorAvatarUrl: z.string().nullable(),
    category: z.string(), // 'B'
    categoryName: z.string(),
    rating: z.number().int().min(1).max(5),
    date: z.string(), // 'YYYY-MM-DD'
    comment: z.string(),
    status: z.enum(['PENDING', 'PUBLIC', 'HIDDEN']),
    statusLabel: z.string(),
});

export type Review = z.infer<typeof reviewSchema>;

const ratingCountSchema = z.object({
    rating: z.number().int(),
    count: z.number().int(),
});

const categoryCountSchema = z.object({
    code: z.string(),
    name: z.string(),
    count: z.number().int(),
});

export const reviewSummarySchema = z.object({
    averageRating: z.number(),
    allCount: z.number().int(),
    publicCount: z.number().int(),
    hiddenCount: z.number().int(),
    pendingCount: z.number().int(),
    ratingCounts: z.array(ratingCountSchema),
    categoryCounts: z.array(categoryCountSchema),
});

export type ReviewSummary = z.infer<typeof reviewSummarySchema>;

const reviewsResponseSchema = z.object({
    items: z.array(reviewSchema),
    totalCount: z.number().int(),
    summary: reviewSummarySchema,
});

export type ReviewsResponse = z.infer<typeof reviewsResponseSchema>;

// First page of the school's reviews plus the summary. Filters / sorting /
// load-more and moderation actions (hide/publish) are later slices (G19).
export function fetchSchoolReviews(
    schoolUuid: string,
): Promise<ReviewsResponse> {
    return fetchValidated(
        reviewsResponseSchema,
        withListLimit(`/api/v1/schools/memberships/${schoolUuid}/reviews/`),
    );
}
