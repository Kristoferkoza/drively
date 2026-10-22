import { NextResponse } from 'next/server';

import type { z } from 'zod';

import type {
    ExamQuestion,
    ExamQuestionOption,
    ExamSessionPayload,
    examSessionPayloadSchema,
} from '@/app/(dashboard)/teoria/lib/schemas';
import { parseApiErrorMessage } from '@/lib/api-errors';
import {
    examAnswerRequestSchema,
    type TheoryAnswerKey,
} from '@/lib/theory/schemas';

type DjangoQuestion = Pick<ExamQuestion, 'id' | 'scope' | 'points' | 'text'> & {
    options: ExamQuestionOption[];
    // Forwarded as Django sends it: the client's media schema normalises it.
    media?: unknown;
    correctAnswer?: TheoryAnswerKey;
    explanation?: string | null;
};

type DjangoCurrentQuestion = DjangoQuestion & {
    startedAt: string;
    readSeconds: number;
    answerSeconds: number;
    deadlineAt: string;
};

type DjangoAnswerRecord = {
    questionId: string;
    selectedAnswer: TheoryAnswerKey | null;
    timedOut: boolean;
    isCorrect?: boolean;
    awardedPoints?: number;
};

type DjangoExamSessionPayload = Pick<
    ExamSessionPayload,
    | 'sessionId'
    | 'accelerated'
    | 'status'
    | 'currentIndex'
    | 'totalQuestions'
    | 'result'
> & {
    licenseCategory?: string | null;
    startedAt: string;
    serverNow?: string;
    globalDeadlineAt: string;
    currentQuestion: DjangoCurrentQuestion | null;
    answers: DjangoAnswerRecord[];
    reviewQuestions?: DjangoQuestion[] | null;
};

const parseDateMs = (value: string): number => {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
};

const toExamQuestion = (question: DjangoQuestion) => ({
    id: question.id,
    scope: question.scope,
    points: question.points,
    text: question.text,
    options: question.options.map(({ key, label }) => ({ key, label })),
    media: question.media,
});

const toCurrentQuestion = (question: DjangoCurrentQuestion | null) => {
    if (!question) return null;

    return {
        ...toExamQuestion(question),
        startedAtMs: parseDateMs(question.startedAt),
        readSeconds: question.readSeconds,
        answerSeconds: question.answerSeconds,
        deadlineAtMs: parseDateMs(question.deadlineAt),
    };
};

const toReviewQuestion = (question: DjangoQuestion) => {
    if (!question.correctAnswer) {
        throw new Error(
            `Review question ${question.id} has no correct answer.`,
        );
    }

    return {
        ...toExamQuestion(question),
        correctAnswer: question.correctAnswer,
        explanation: question.explanation?.trim() || undefined,
    };
};

const toAnswerRecord = (answer: DjangoAnswerRecord) => ({
    questionId: answer.questionId,
    selectedAnswer: answer.selectedAnswer,
    timedOut: answer.timedOut,
    isCorrect: answer.isCorrect ?? false,
    awardedPoints: answer.awardedPoints ?? 0,
});

// The client parses this with the schema, so the route answers the schema's input.
const toFrontendExamSessionPayload = (
    payload: DjangoExamSessionPayload,
): z.input<typeof examSessionPayloadSchema> => {
    return {
        sessionId: payload.sessionId,
        licenseCategory: payload.licenseCategory,
        accelerated: payload.accelerated,
        status: payload.status,
        currentIndex: payload.currentIndex,
        totalQuestions: payload.totalQuestions,
        startedAtMs: parseDateMs(payload.startedAt),
        serverNowMs: payload.serverNow
            ? parseDateMs(payload.serverNow)
            : undefined,
        globalDeadlineAtMs: parseDateMs(payload.globalDeadlineAt),
        currentQuestion: toCurrentQuestion(payload.currentQuestion),
        answers: payload.answers.map(toAnswerRecord),
        reviewQuestions: payload.reviewQuestions?.map(toReviewQuestion) ?? null,
        result: payload.result,
    };
};

export const proxyExamSessionResponse = async (
    response: Response,
    fallbackErrorMessage: string,
): Promise<NextResponse> => {
    if (!response.ok) {
        return NextResponse.json(
            {
                message: await parseApiErrorMessage(
                    response,
                    fallbackErrorMessage,
                ),
            },
            { status: response.status },
        );
    }

    const body: unknown = await response.json().catch(() => null);

    return NextResponse.json(
        toFrontendExamSessionPayload(body as DjangoExamSessionPayload),
        { status: response.status },
    );
};

/** The answer body both answer routes forward, or the 400 a malformed one gets. */
export const readExamAnswerBody = async (request: Request) => {
    const parsed = examAnswerRequestSchema.safeParse(
        await request.json().catch(() => null),
    );
    if (!parsed.success) {
        return NextResponse.json(
            { message: 'Nieprawidłowe dane odpowiedzi.' },
            { status: 400 },
        );
    }

    return {
        questionId: parsed.data.questionId,
        selectedAnswer: parsed.data.selectedAnswer ?? null,
    };
};
