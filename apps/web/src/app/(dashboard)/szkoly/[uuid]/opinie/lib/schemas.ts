import z from 'zod';

import { dateSchema } from '@/lib/schemas/transforms';

export const schoolReviewStatusSchema = z.enum(['PENDING', 'PUBLIC', 'HIDDEN']);

export const schoolReviewSchema = z.object({
    uuid: z.uuid(),
    authorName: z.string(),
    authorAvatarUrl: z.string().nullable(),
    category: z.string(),
    categoryName: z.string(),
    rating: z.int().min(1).max(5),
    date: dateSchema,
    comment: z.string(),
    status: schoolReviewStatusSchema,
    statusLabel: z.string(),
});

export const reviewRatingCountSchema = z.object({
    rating: z.int().min(1).max(5),
    count: z.int(),
});

export const reviewCategoryCountSchema = z.object({
    code: z.string(),
    name: z.string(),
    count: z.int(),
});

export const schoolReviewsSummarySchema = z.object({
    averageRating: z.number(),
    allCount: z.int(),
    publicCount: z.int(),
    hiddenCount: z.int(),
    pendingCount: z.int(),
    ratingCounts: z.array(reviewRatingCountSchema),
    categoryCounts: z.array(reviewCategoryCountSchema),
});

export const schoolReviewsResponseSchema = z.object({
    items: z.array(schoolReviewSchema),
    totalCount: z.int(),
    summary: schoolReviewsSummarySchema,
});

export type SchoolReviewStatus = z.infer<typeof schoolReviewStatusSchema>;
export type SchoolReview = z.infer<typeof schoolReviewSchema>;
export type SchoolReviewsSummary = z.infer<typeof schoolReviewsSummarySchema>;
export type SchoolReviewsResponse = z.infer<typeof schoolReviewsResponseSchema>;
