import { z } from 'zod';

import {
    createRawSchema,
    dateSchema,
    dateTimeSchema,
    nullableDecimalNumberSchema,
} from '@/lib/schemas/transforms';

// The training register (książka ewidencji osób szkolonych) the
// school keeps under § 6 and completes under § 17 once training ends or is
// interrupted. Derived from the enrollments, there is no second table.
const trainingRegisterSchema = z.object({
    schoolName: z.string(),
    legalBasis: z.string(),
    registerVersion: z.string(),
    year: z.number().nullable(),
    availableYears: z.array(z.number()),
    entries: z.array(
        z.object({
            ordinal: z.number(),
            // The year the ordinal counts within. Numbering restarts with each
            // book, so without this the table shows two rows numbered 1 and no
            // way to tell which book either belongs to.
            registerYear: z.number().nullable(),
            enrollmentUuid: z.string(),
            fullName: z.string(),
            birthDate: dateSchema.nullable(),
            pkkNumber: z.string(),
            category: z.string(),
            startedAt: dateSchema.nullable(),
            instructorName: z.string(),
            instructorRecordNumber: z.string(),
            theoryHours: z.number().nullable(),
            practiceHours: nullableDecimalNumberSchema,
            closedAt: dateTimeSchema.nullable(),
            closureReasonLabel: z.string(),
            isClosed: z.boolean(),
        }),
    ),
    summary: z.object({
        totalCount: z.number(),
        closedCount: z.number(),
        openCount: z.number(),
    }),
});

export const rawTrainingRegisterSchema = createRawSchema(
    trainingRegisterSchema,
);

export type TrainingRegister = z.infer<typeof trainingRegisterSchema>;
