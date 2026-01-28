import z from 'zod';

import { dateTimeSchema } from '@/lib/schemas/transforms';

import { categorySchema } from '../category';

export const reviewSchema = z.object({
    uuid: z.uuid(),

    authorName: z.string(),
    authorAvatarUrl: z.url().optional(),

    rating: z.number().min(1).max(5),
    comment: z.string(),
    date: dateTimeSchema,
    category: categorySchema,
});

export type Review = z.infer<typeof reviewSchema>;
