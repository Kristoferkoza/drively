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

const reviewSummary = z.object({
    ratingAvg: z.number().min(1).max(5).optional(),
    reviewCount: z.number().int().min(0).default(0),
});

export const instructorSchema = z
    .object({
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
        experienceYears: z.number().int(),

        // Logistics / matching
        languages: z.array(languageSchema).default(['pl']),

        // Scheduling
        availability: weeklyAvailabilitySchema.optional(),

        // Public contact (optional)
        contact: contactSchema.optional(),

        // Aggregates
        stats: reviewSummary.default({ ratingAvg: undefined, reviewCount: 0 }),
    })
    .transform((instructor) => ({
        ...instructor,
        fullName: `${instructor.firstName} ${instructor.lastName}`,
    }));

export type Instructor = z.infer<typeof instructorSchema>;
