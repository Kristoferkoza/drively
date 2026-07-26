import { z } from 'zod';

import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';

// L26-TEO-02: the student's own practice in the Drively question bank, shown to
// the school as a signal. It never moves a statutory readiness flag — passing
// the question bank is not passing the exam the law means.
export const theoryPracticeSignalSchema = z.object({
    attempts: z.array(
        z.object({
            finishedAt: dateTimeSchema.nullable(),
            score: z.number(),
            maxScore: z.number(),
            passScore: z.number(),
            passed: z.boolean(),
            category: z.string(),
        }),
    ),
    attemptCount: z.number(),
    passedCount: z.number(),
    bestScore: z.number(),
    lastAttemptAt: dateTimeSchema.nullable(),
    isFormalReadiness: z.boolean(),
});

export const rawTheoryPracticeSignalSchema = createRawSchema(
    theoryPracticeSignalSchema,
);

export type TheoryPracticeSignal = z.infer<typeof theoryPracticeSignalSchema>;
