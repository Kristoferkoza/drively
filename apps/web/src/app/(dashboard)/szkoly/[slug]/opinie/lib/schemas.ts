import z from 'zod';

import { reviewSchema } from '@/components/reviews/schemas';

import { paginatedSchema } from '@/lib/pagination';

const reviewRatingCountSchema = z.object({
    rating: z.int().min(1).max(5),
    count: z.int(),
});

const reviewCategoryCountSchema = z.object({
    code: z.string(),
    name: z.string(),
    count: z.int(),
});

const schoolReviewsSummarySchema = z.object({
    averageRating: z.number(),
    allCount: z.int(),
    publicCount: z.int(),
    hiddenCount: z.int(),
    pendingCount: z.int(),
    ratingCounts: z.array(reviewRatingCountSchema),
    categoryCounts: z.array(reviewCategoryCountSchema),
});

export const schoolReviewsResponseSchema = paginatedSchema(reviewSchema).extend(
    {
        summary: schoolReviewsSummarySchema,
    },
);

export type SchoolReview = z.infer<typeof reviewSchema>;
export type SchoolReviewsSummary = z.infer<typeof schoolReviewsSummarySchema>;
export type SchoolReviewsResponse = z.infer<typeof schoolReviewsResponseSchema>;
