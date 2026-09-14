import z from 'zod';

import { paginatedSchema } from '@/lib/pagination';
import { dateSchema } from '@/lib/schemas/transforms';
import { reviewStatusSchema } from '@/lib/status/reviews';

export const schoolReviewSchema = z.object({
    uuid: z.uuid(),
    authorName: z.string(),
    authorAvatarUrl: z.string().nullable(),
    category: z.string(),
    categoryName: z.string(),
    rating: z.int().min(1).max(5),
    date: dateSchema,
    comment: z.string(),
    status: reviewStatusSchema,
    statusLabel: z.string(),
});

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

export const schoolReviewsResponseSchema = paginatedSchema(
    schoolReviewSchema,
).extend({
    summary: schoolReviewsSummarySchema,
});

export type SchoolReview = z.infer<typeof schoolReviewSchema>;
export type SchoolReviewsSummary = z.infer<typeof schoolReviewsSummarySchema>;
export type SchoolReviewsResponse = z.infer<typeof schoolReviewsResponseSchema>;
