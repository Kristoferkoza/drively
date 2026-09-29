import { NextResponse } from 'next/server';

import type {
    ExamAnswerKey,
    ExamAnswerRecord,
    ExamMedia,
    ExamQuestion,
    ExamQuestionOption,
    ExamQuestionPublic,
    ExamQuestionState,
    ExamSessionPayload,
} from '@/app/(dashboard)/teoria/lib/exam-session-types';
import { parseApiErrorMessage } from '@/lib/api-errors';
import { examAnswerRequestSchema } from '@/lib/theory/schemas';

type DjangoExamMedia = {
    type: 'image' | 'video';
    url?: string | null;
    mimeType?: string | null;
    title?: string | null;
    alt?: string | null;
};

type DjangoQuestionOption = {
    key: ExamAnswerKey;
    label: string;
};

type DjangoQuestion = {
    id: string;
    sourceQuestionId?: string;
    scope: 'basic' | 'specialist';
    points: 1 | 2 | 3;
    text: string;
    options: DjangoQuestionOption[];
    media?: DjangoExamMedia | null;
    correctAnswer?: ExamAnswerKey;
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
    selectedAnswer: ExamAnswerKey | null;
    timedOut: boolean;
    isCorrect?: boolean;
    awardedPoints?: number;
};

type DjangoExamSessionPayload = {
    sessionId: string;
    licenseCategory?: string;
    accelerated: boolean;
    status: 'in-progress' | 'finished' | 'expired';
    currentIndex: number;
    totalQuestions: number;
    startedAt: string;
    serverNow?: string;
    globalDeadlineAt: string;
    currentQuestion: DjangoCurrentQuestion | null;
    answers: DjangoAnswerRecord[];
    reviewQuestions?: DjangoQuestion[] | null;
    result: ExamSessionPayload['result'];
};

const parseDateMs = (value: string): number => {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
};

const normalizeString = (value: string | null | undefined): string => {
    return value?.trim() || '';
};

const toExamMedia = (media?: DjangoExamMedia | null): ExamMedia | undefined => {
    if (!media) return undefined;

    // `media.title` is the file name the importer keys on, so it is neither a
    // caption nor a usable fallback for the alt text.
    const alt = normalizeString(media.alt) || 'Materiał do pytania';

    return {
        type: media.type,
        src: normalizeString(media.url) || undefined,
        mimeType: normalizeString(media.mimeType) || undefined,
        description: alt,
        alt,
    };
};

const toExamOptions = (
    options: DjangoQuestionOption[],
): ExamQuestionOption[] => {
    return options.map((option) => ({
        key: option.key,
        label: option.label,
    }));
};

const toExamQuestion = (question: DjangoQuestion): ExamQuestionPublic => {
    return {
        id: question.id,
        scope: question.scope,
        points: question.points,
        text: question.text,
        options: toExamOptions(question.options),
        media: toExamMedia(question.media),
    };
};

const toCurrentQuestion = (
    question: DjangoCurrentQuestion | null,
): ExamQuestionState | null => {
    if (!question) return null;

    return {
        ...toExamQuestion(question),
        startedAtMs: parseDateMs(question.startedAt),
        readSeconds: question.readSeconds,
        answerSeconds: question.answerSeconds,
        deadlineAtMs: parseDateMs(question.deadlineAt),
    };
};

const toReviewQuestion = (question: DjangoQuestion): ExamQuestion => {
    if (!question.correctAnswer) {
        throw new Error(
            `Review question ${question.id} has no correct answer.`,
        );
    }

    return {
        ...toExamQuestion(question),
        correctAnswer: question.correctAnswer,
        explanation: normalizeString(question.explanation) || undefined,
    };
};

const toAnswerRecord = (answer: DjangoAnswerRecord): ExamAnswerRecord => {
    return {
        questionId: answer.questionId,
        selectedAnswer: answer.selectedAnswer,
        timedOut: answer.timedOut,
        isCorrect: answer.isCorrect ?? false,
        awardedPoints: answer.awardedPoints ?? 0,
    };
};

const toFrontendExamSessionPayload = (
    payload: DjangoExamSessionPayload,
): ExamSessionPayload => {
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
