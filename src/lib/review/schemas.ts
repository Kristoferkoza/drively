import z from 'zod';

import { dateTimeSchema } from '@/lib/schemas/transforms';

import { licenseCategoryCodeSchema } from '../category';

export const reviewSchema = z.object({
    uuid: z.uuid(),

    authorFirstName: z.string(),
    authorLastName: z.string(),
    authorAvatarUrl: z.url().optional(),

    rating: z.number().min(1).max(5),
    comment: z.string().trim().min(1).max(1000).optional(),
    date: dateTimeSchema,
    category: licenseCategoryCodeSchema,
}).transform((review) => ({
    ...review,
    authorFullName: `${review.authorFirstName} ${review.authorLastName}`
}));

export type Review = z.infer<typeof reviewSchema>;
