import { z } from 'zod';

import {
    theoryAnswerKeySchema,
    theoryQuestionScopeSchema,
} from '@/lib/theory/schemas';

import { theoryQuestionMediaSchema } from './media';

// A catalogue question as practice, quick review and the mistakes list read it.
export const theoryQuestionSchema = z.object({
    id: z.number(),
    sourceQuestionId: z.string().min(1),
    scope: theoryQuestionScopeSchema,
    points: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    text: z.string().min(1),
    options: z.array(
        z.object({
            key: theoryAnswerKeySchema,
            label: z.string().min(1),
        }),
    ),
    media: theoryQuestionMediaSchema.nullable().optional(),
});

// Validated, not cast: the largest stateful payload in theory, so a shape that
// quietly differs makes a running exam behave strangely. Point values are
// statutory, so widening the literal unions would only hide a catalogue defect.
const examQuestionPublicSchema = z.object({
    id: z.string().min(1),
    scope: theoryQuestionScopeSchema,
    points: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    text: z.string(),
    options: z.array(
        z.object({ key: theoryAnswerKeySchema, label: z.string() }),
    ),
    media: theoryQuestionMediaSchema.nullish(),
});

const examQuestionStateSchema = examQuestionPublicSchema.extend({
    startedAtMs: z.number(),
    readSeconds: z.number(),
    answerSeconds: z.number(),
    deadlineAtMs: z.number(),
});

const examQuestionSchema = examQuestionPublicSchema.extend({
    correctAnswer: theoryAnswerKeySchema,
    explanation: z.string().optional(),
});

const examAnswerRecordSchema = z.object({
    questionId: z.string().min(1),
    selectedAnswer: theoryAnswerKeySchema.nullable(),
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
    // Django sends a nullable category id and the route passes it straight through.
    licenseCategory: z
        .string()
        .nullish()
        .transform((value) => value ?? undefined),
    accelerated: z.boolean(),
    status: z.enum(['in-progress', 'finished', 'expired']),
    currentIndex: z.number(),
    totalQuestions: z.number(),
    startedAtMs: z.number(),
    serverNowMs: z.number().optional(),
    globalDeadlineAtMs: z.number(),
    currentQuestion: examQuestionStateSchema.nullable(),
    answers: z.array(examAnswerRecordSchema),
    reviewQuestions: z.array(examQuestionSchema).nullish(),
    result: examResultSchema.nullable(),
});

// The backend's verdict on one answer in category practice, quick review and the mistakes quiz.
export const practiceAnswerResultSchema = z.object({
    sourceQuestionId: z.string().min(1),
    selectedAnswer: theoryAnswerKeySchema,
    isCorrect: z.boolean(),
    correctAnswer: theoryAnswerKeySchema,
    explanation: z.string().nullable(),
    answeredAt: z.string().min(1),
    resolved: z.boolean(),
});

export type ExamScope = z.infer<typeof theoryQuestionScopeSchema>;
export type ExamQuestionOption = z.infer<
    typeof examQuestionPublicSchema
>['options'][number];
export type ExamQuestionState = z.infer<typeof examQuestionStateSchema>;
export type ExamQuestion = z.infer<typeof examQuestionSchema>;
export type ExamAnswerRecord = z.infer<typeof examAnswerRecordSchema>;
export type ExamSessionPayload = z.infer<typeof examSessionPayloadSchema>;
export type PracticeAnswerResult = z.infer<typeof practiceAnswerResultSchema>;

export type SubmitPracticeAnswerState =
    | { success: true; result: PracticeAnswerResult }
    | { success: false; message: string };
