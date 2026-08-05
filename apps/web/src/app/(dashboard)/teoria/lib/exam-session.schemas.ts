import { z } from 'zod';

import { theoryQuestionMediaSchema } from './media';

/**
 * The exam session payload, validated instead of cast (L26-HYG-07).
 *
 * `examSessionClient.ts` used to read every response as
 * `(await response.json()) as ExamSessionPayload`, which is a promise the
 * compiler makes and nobody keeps. This is the largest and most stateful payload
 * in the theory module: it carries the current question, its two deadlines and
 * every answer so far, so a shape that quietly differs does not fail loudly, it
 * makes a running exam behave strangely.
 *
 * The literal unions below are read off the product, not guessed. Measured
 * against the imported official catalogue: **3569 questions, points exclusively
 * 1, 2 and 3**, scope exclusively `basic` and `specialist`, and the three
 * session statuses are the full `ExamSessionStatus` enum. Point values are also
 * statutory rather than a product choice, so widening them "just in case" would
 * only hide a real catalogue defect.
 */
const examAnswerKeySchema = z.enum(['YES', 'NO', 'A', 'B', 'C']);

const examQuestionPublicSchema = z.object({
    id: z.string().min(1),
    scope: z.enum(['basic', 'specialist']),
    points: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    text: z.string(),
    options: z.array(z.object({ key: examAnswerKeySchema, label: z.string() })),
    media: theoryQuestionMediaSchema.optional(),
});

const examQuestionStateSchema = examQuestionPublicSchema.extend({
    startedAtMs: z.number().finite(),
    readSeconds: z.number(),
    answerSeconds: z.number(),
    deadlineAtMs: z.number().finite(),
});

const examQuestionSchema = examQuestionPublicSchema.extend({
    correctAnswer: examAnswerKeySchema,
    explanation: z.string().optional(),
});

const examAnswerRecordSchema = z.object({
    questionId: z.string().min(1),
    selectedAnswer: examAnswerKeySchema.nullable(),
    isCorrect: z.boolean(),
    awardedPoints: z.number(),
    timedOut: z.boolean(),
});

const examResultSchema = z.object({
    score: z.number(),
    maxScore: z.number(),
    passScore: z.number(),
    passed: z.boolean(),
    correctAnswers: z.number(),
    totalAnswers: z.number(),
});

export const examSessionPayloadSchema = z.object({
    sessionId: z.string().min(1),
    // Django sends the category id, which is nullable there. The route passes it
    // straight through, so the value really can arrive as `null` even though the
    // hand-written type said `string | undefined`; normalising here keeps the two
    // in step instead of letting a null travel under a type that forbids it.
    licenseCategory: z
        .string()
        .nullish()
        .transform((value) => value ?? undefined),
    status: z.enum(['in-progress', 'finished', 'expired']),
    currentIndex: z.number(),
    totalQuestions: z.number(),
    startedAtMs: z.number().finite(),
    serverNowMs: z.number().finite().optional(),
    globalDeadlineAtMs: z.number().finite(),
    currentQuestion: examQuestionStateSchema.nullable(),
    answers: z.array(examAnswerRecordSchema),
    reviewQuestions: z.array(examQuestionSchema).nullish(),
    result: examResultSchema.nullable(),
});

export type ExamSessionPayloadFromApi = z.infer<
    typeof examSessionPayloadSchema
>;
