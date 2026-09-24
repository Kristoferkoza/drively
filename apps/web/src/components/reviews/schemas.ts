import z from 'zod';

import { dateSchema } from '@/lib/schemas/transforms';
import { reviewStatusSchema } from '@/lib/status/reviews';

// A review as the school panel and the learner's own course read it.
export const reviewSchema = z.object({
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
