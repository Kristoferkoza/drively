import z from 'zod';

import { categorySchema } from '../category';

export const courseExtraSchema = z.object({
    uuid: z.uuid(),
    name: z.string(),
    description: z.string(),
    price: z.number(),
});

export const courseSchema = z.object({
    uuid: z.uuid(),
    category: categorySchema,
    basePrice: z.number(),
    theoryHours: z.number().int(),
    practiceHours: z.number().int(),
    extras: z.array(courseExtraSchema),
    installmentAvailable: z.boolean(),
    installmentMonths: z.number().int().positive().optional(),
});

export type Course = z.infer<typeof courseSchema>;
export type CourseExtra = z.infer<typeof courseExtraSchema>;
