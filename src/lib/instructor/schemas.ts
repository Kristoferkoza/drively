import { z } from 'zod';

import { licenseCategoryCodeSchema } from '../category';
import { languageSchema } from '../schemas/language';
import { weeklyAvailabilitySchema } from '../time';

const contactSchema = z.object({
    phone: z.string().trim().optional(),
    email: z.email().optional(),
});

const qualificationsSchema = z.object({
    isExaminer: z.boolean().default(false),
    isDrivingTechniqueInstructor: z.boolean().default(false),
    teachesTheory: z.boolean().default(false),
});

const statsSchema = z.object({
    ratingAvg: z.number().min(0).max(5).default(0),
    reviewCount: z.number().int().min(0).default(0),
});

export const instructorSchema = z.object({
    uuid: z.uuid(),

    // Identity / presentation
    firstName: z.string(),
    lastName: z.string(),
    avatarUrl: z.url().optional(),
    description: z.string().trim().min(1).max(4000).optional(),

    // What they teach
    categories: z.array(licenseCategoryCodeSchema).min(1),
    qualifications: qualificationsSchema.default({
        isExaminer: false,
        isDrivingTechniqueInstructor: false,
        teachesTheory: false,
    }),

    // Experience
    sinceYear: z.number().int().min(1950).max(2100).optional(),

    // Logistics / matching
    languages: z.array(languageSchema).default(['pl']),

    // Scheduling
    availability: weeklyAvailabilitySchema.optional(),

    // Public contact (optional)
    contact: contactSchema.optional(),

    // Aggregates
    stats: statsSchema.default({ ratingAvg: 0, reviewCount: 0 }),
}).transform((instructor) => ({
    ...instructor,
    fullName: `${instructor.firstName} ${instructor.lastName}`
}));

export type Instructor = z.infer<typeof instructorSchema>;
