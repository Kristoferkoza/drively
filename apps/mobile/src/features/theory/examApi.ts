import { z } from 'zod';

import { apiFetch } from '@/lib/api/client';

import { practiceMediaSchema, type AnswerKey } from './api';

// The exam clock is the server's: the client counts down from its timestamps and
// force-submits on timeout. Creation is quota-gated, not subscription-gated.

const examQuestionSchema = z.object({
    id: z.string(), // ExamSessionQuestion UUID, the questionId when submitting
    sourceQuestionId: z.string(),
    scope: z.enum(['basic', 'specialist']),
    points: z.number(),
    text: z.string(),
    options: z.array(z.object({ key: z.string(), label: z.string() })).min(1),
    media: practiceMediaSchema.nullish(),
    startedAt: z.string(),
    readSeconds: z.number(),
    answerSeconds: z.number(),
    deadlineAt: z.string(),
});

const examAnswerRecordSchema = z.object({
    questionId: z.string(),
    selectedAnswer: z.string().nullable(),
    timedOut: z.boolean(),
    isCorrect: z.boolean().nullish(),
    awardedPoints: z.number().nullish(),
});

const examReviewQuestionSchema = z.object({
    sourceQuestionId: z.string().nullish(),
    scope: z.enum(['basic', 'specialist']).nullish(),
    points: z.number().nullish(),
    text: z.string(),
    options: z.array(z.object({ key: z.string(), label: z.string() })),
    media: practiceMediaSchema.nullish(),
    correctAnswer: z.string(),
    explanation: z.string().nullish(),
});

const examResultSchema = z.object({
    score: z.number(),
    maxScore: z.number(),
    passScore: z.number(),
    passed: z.boolean(),
    correctAnswers: z.number(),
    totalAnswers: z.number(),
});

const examSessionSchema = z.object({
    sessionId: z.string(),
    licenseCategory: z.string().nullish(),
    accelerated: z.boolean(),
    status: z.enum(['in-progress', 'finished', 'expired']),
    currentIndex: z.number(),
    totalQuestions: z.number(),
    startedAt: z.string(),
    serverNow: z.string(),
    globalDeadlineAt: z.string(),
    currentQuestion: examQuestionSchema.nullable(),
    answers: z.array(examAnswerRecordSchema),
    reviewQuestions: z.array(examReviewQuestionSchema).nullish(),
    result: examResultSchema.nullable(),
});

export type ExamSession = z.infer<typeof examSessionSchema>;

const parseSession = (data: unknown) => examSessionSchema.parse(data);

export function createExamSession(
    licenseCategory: string,
    accelerated: boolean,
): Promise<ExamSession> {
    return apiFetch('/api/v1/theory/exam-sessions/', {
        method: 'POST',
        body: { licenseCategory, accelerated },
    }).then(parseSession);
}

export function fetchExamSession(sessionId: string): Promise<ExamSession> {
    return apiFetch(
        `/api/v1/theory/exam-sessions/${encodeURIComponent(sessionId)}/`,
    ).then(parseSession);
}

export function submitExamAnswer(
    sessionId: string,
    questionId: string,
    selectedAnswer: AnswerKey | null,
): Promise<ExamSession> {
    return apiFetch(
        `/api/v1/theory/exam-sessions/${encodeURIComponent(
            sessionId,
        )}/answers/`,
        { method: 'POST', body: { questionId, selectedAnswer } },
    ).then(parseSession);
}

export function finishExamSession(sessionId: string): Promise<ExamSession> {
    return apiFetch(
        `/api/v1/theory/exam-sessions/${encodeURIComponent(sessionId)}/finish/`,
        { method: 'POST' },
    ).then(parseSession);
}
