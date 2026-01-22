import { z } from 'zod';

import { categorySchema } from '../category';

export const instructorSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
    avatarUrl: z.string().optional(),
    rating: z.number(),
    reviewCount: z.number().int(),
    experience: z.number().int(),
    categories: z.array(categorySchema),
    description: z.string(),
});

export type Instructor = z.infer<typeof instructorSchema>;
