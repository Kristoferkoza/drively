import { z } from 'zod';

import { ApiError, apiFetch } from '@/lib/api/client';
import { API_URL } from '@/lib/env';

// Default license category (B = car) when the user hasn't picked one.
export const DEFAULT_LICENSE_CATEGORY = 'B';

// GET /api/v1/theory/license-categories/ (backend TheoryLicenseCategorySerializer).
const licenseCategorySchema = z.object({
    code: z.string().min(1),
    name: z.string().min(1),
    order: z.number().int().nonnegative(),
});
const licenseCategoryListSchema = z.array(licenseCategorySchema);

export type LicenseCategory = z.infer<typeof licenseCategorySchema>;

// GET /api/v1/theory/summary/ (backend TheorySummarySerializer). Mirrors the web
// theorySummarySchema; the backend renders camelCase JSON (see account userSchema).
const theorySummarySchema = z.object({
    licenseCategory: z.string().min(1).optional(),
    totalQuestions: z.number().int().nonnegative(),
    answeredQuestions: z.number().int().nonnegative(),
    accuracy: z.number().int().min(0).max(100),
    mistakesCount: z.number().int().nonnegative(),
    examAttemptsCount: z.number().int().nonnegative(),
    bestExamScore: z.number().int().nonnegative().nullable(),
    lastExamScore: z.number().int().nonnegative().nullable(),
});

export type TheorySummary = z.infer<typeof theorySummarySchema>;

// A user with no theory activity yet: mirrors the web fallback so a missing
// summary reads as zeros, not an error.
const EMPTY_THEORY_SUMMARY: TheorySummary = {
    totalQuestions: 0,
    answeredQuestions: 0,
    accuracy: 0,
    mistakesCount: 0,
    examAttemptsCount: 0,
    bestExamScore: null,
    lastExamScore: null,
};

export function fetchLicenseCategories(): Promise<LicenseCategory[]> {
    return apiFetch('/api/v1/theory/license-categories/').then((data) =>
        licenseCategoryListSchema.parse(data),
    );
}

// Pick the requested code if the backend allows it, else the default (B), else
// the first available category (mirrors web resolveTheoryLicenseCategoryCode).
export function resolveLicenseCategory(
    categories: LicenseCategory[],
    requested?: string,
): string {
    const codes = new Set(categories.map((category) => category.code));
    const normalized = requested?.trim().toUpperCase();

    if (normalized && codes.has(normalized)) return normalized;
    if (codes.has(DEFAULT_LICENSE_CATEGORY)) return DEFAULT_LICENSE_CATEGORY;
    return categories[0]?.code ?? DEFAULT_LICENSE_CATEGORY;
}

export async function fetchTheorySummary(
    licenseCategory: string,
): Promise<TheorySummary> {
    try {
        const data = await apiFetch(
            `/api/v1/theory/summary/?license_category=${encodeURIComponent(
                licenseCategory,
            )}`,
        );
        return theorySummarySchema.parse(data);
    } catch (error) {
        // No data for this category yet -> empty summary (web falls back on
        // 403/404 too). 401 stays an AuthError so the session can sign out.
        if (isGateStatus(error)) {
            return EMPTY_THEORY_SUMMARY;
        }
        throw error;
    }
}

// GET /api/v1/payments/access/ -> the single field the client reads to decide
// whether to show the theory paywall. Body is { theory: {...} }.
const theoryAccessSchema = z.object({
    hasTheoryAccess: z.boolean(),
    hasPremiumAccess: z.boolean(),
    freeExamAttemptsPerDay: z.number().int().nonnegative(),
    freeExamAttemptsRemainingToday: z.number().int().nonnegative(),
    canCreateExamSession: z.boolean(),
});

export type TheoryAccess = z.infer<typeof theoryAccessSchema>;

// Fully-locked fallback (same as the web): on an unreachable access endpoint we
// show the paywall rather than risk unlocking paid features by accident.
const LOCKED_THEORY_ACCESS: TheoryAccess = {
    hasTheoryAccess: false,
    hasPremiumAccess: false,
    freeExamAttemptsPerDay: 1,
    freeExamAttemptsRemainingToday: 0,
    canCreateExamSession: false,
};

export async function fetchTheoryAccess(): Promise<TheoryAccess> {
    try {
        const data = await apiFetch('/api/v1/payments/access/');
        return theoryAccessSchema.parse(
            (data as { theory?: unknown }).theory ?? data,
        );
    } catch (error) {
        if (isGateStatus(error)) return LOCKED_THEORY_ACCESS;
        throw error;
    }
}

// GET /api/v1/theory/exam-attempts/ (exam history, newest first).
const examAttemptSchema = z.object({
    sessionId: z.string(),
    licenseCategory: z.string().min(1).optional(),
    status: z.enum(['finished', 'expired']),
    startedAt: z.string(),
    finishedAt: z.string().nullable(),
    durationSeconds: z.number().int().nonnegative().nullable(),
    score: z.number().int().nonnegative(),
    maxScore: z.number().int().positive(),
    passScore: z.number().int().positive(),
    passed: z.boolean(),
    correctAnswers: z.number().int().nonnegative(),
    totalAnswers: z.number().int().positive(),
});

export type ExamAttempt = z.infer<typeof examAttemptSchema>;

export async function fetchExamAttempts(
    licenseCategory: string,
): Promise<ExamAttempt[]> {
    try {
        const data = await apiFetch(
            `/api/v1/theory/exam-attempts/?license_category=${encodeURIComponent(
                licenseCategory,
            )}`,
        );
        return z.array(examAttemptSchema).parse(data);
    } catch (error) {
        // No history for this category -> empty list, same as web (401 stays
        // an AuthError so the session can sign out).
        if (isGateStatus(error)) return [];
        throw error;
    }
}

// The "not entitled / nothing here" statuses that degrade to an empty view.
// 401 is deliberately excluded: it must stay an AuthError so the session can
// sign the user out.
function isGateStatus(error: unknown): boolean {
    return (
        error instanceof ApiError &&
        (error.status === 403 || error.status === 404)
    );
}

// These endpoints are subscription-gated: the backend answers 403 for free users,
// so the screens check access before fetching rather than swallowing the error here.

// Answer options are keyed by the WORD answer enum.
// A plain union, not a Zod enum: nothing ever parsed with it, so the schema
// was a type written the long way and shipped an object to the bundle for it.
export type AnswerKey = 'YES' | 'NO' | 'A' | 'B' | 'C';

// The backend answers a root-relative media path because the web app proxies it. A
// React Native `Image` has no origin to resolve against, so the string is not a
// location. Joined to the API host here; an absolute URL passes through.
export const toAbsoluteMediaUrl = (
    url: string | null | undefined,
): string | null => {
    if (!url) return null;
    return url.startsWith('/') ? `${API_URL}${url}` : url;
};

// Question media (road-sign image / clip). Backend sends `url`; we render images
// and note video as web-only for now (see QuestionMedia).
export const practiceMediaSchema = z.object({
    type: z.enum(['image', 'video']),
    url: z.string().nullish().transform(toAbsoluteMediaUrl),
    title: z.string().nullish(),
    alt: z.string().nullish(),
});
export type PracticeMedia = z.infer<typeof practiceMediaSchema>;

// Shared question shape across the practice modes. `topic` is absent on the
// mistakes feed, hence optional.
const practiceQuestionSchema = z.object({
    sourceQuestionId: z.string(),
    scope: z.enum(['basic', 'specialist']),
    points: z.number(),
    text: z.string(),
    options: z.array(z.object({ key: z.string(), label: z.string() })).min(1),
    media: practiceMediaSchema.nullish(),
    topic: z.string().nullish(),
});
export type PracticeQuestion = z.infer<typeof practiceQuestionSchema>;

// Result of submitting one practice answer (shared by all practice modes).
const practiceAnswerResultSchema = z.object({
    sourceQuestionId: z.string(),
    selectedAnswer: z.string(),
    isCorrect: z.boolean(),
    correctAnswer: z.string(),
    explanation: z.string().nullable(),
    answeredAt: z.string(),
    resolved: z.boolean(),
});
export type PracticeAnswerResult = z.infer<typeof practiceAnswerResultSchema>;

const parseQuestions = (data: unknown) =>
    z.array(practiceQuestionSchema).parse(data);
const parseAnswerResult = (data: unknown) =>
    practiceAnswerResultSchema.parse(data);

// GET/POST /api/v1/theory/quick-review/ (5 mixed questions, summary mode).
export function fetchQuickReviewQuestions(
    licenseCategory: string,
): Promise<PracticeQuestion[]> {
    return apiFetch(
        `/api/v1/theory/quick-review/?license_category=${encodeURIComponent(
            licenseCategory,
        )}`,
    ).then(parseQuestions);
}

// The identifier makes the send repeatable, because the backend records one answer
// per identifier. The timestamp keeps the answer in its place, so a replay arriving
// late does not bury a better answer given since.
export type AnswerReplay = { clientAnswerId: string; answeredAt: string };

export function submitQuickReviewAnswer(
    sourceQuestionId: string,
    selectedAnswer: AnswerKey,
    licenseCategory: string,
    replay?: AnswerReplay,
): Promise<PracticeAnswerResult> {
    return apiFetch(
        `/api/v1/theory/quick-review/${encodeURIComponent(
            sourceQuestionId,
        )}/answer/`,
        {
            method: 'POST',
            body: { selectedAnswer, licenseCategory, ...replay },
        },
    ).then(parseAnswerResult);
}

// GET/POST /api/v1/theory/mistakes/ (previously-wrong questions, feedback mode).
export function fetchMistakeQuestions(
    licenseCategory: string,
): Promise<PracticeQuestion[]> {
    return apiFetch(
        `/api/v1/theory/mistakes/?license_category=${encodeURIComponent(
            licenseCategory,
        )}`,
    ).then(parseQuestions);
}

export function submitMistakeAnswer(
    sourceQuestionId: string,
    selectedAnswer: AnswerKey,
    licenseCategory: string,
): Promise<PracticeAnswerResult> {
    return apiFetch(
        `/api/v1/theory/mistakes/${encodeURIComponent(
            sourceQuestionId,
        )}/answer/`,
        { method: 'POST', body: { selectedAnswer, licenseCategory } },
    ).then(parseAnswerResult);
}

// --- Categories (topic grid + per-category quiz) ---------------------------
// Also subscription-gated. The `id` is one of the 9 fixed topic slugs and is
// used verbatim as the {categoryId} path segment.
const theoryCategorySchema = z.object({
    id: z.string(),
    name: z.string(),
    description: z.string(),
    // Web maps blue/navy/yellow/red/green/gray -> an accent; unknown -> navy.
    iconColor: z.string().nullish(),
    completedQuestions: z.number(),
    totalQuestions: z.number(),
    topics: z.array(z.string()).nullish(),
});
export type TheoryCategory = z.infer<typeof theoryCategorySchema>;

// GET /api/v1/theory/categories/ (topic grid with per-user progress).
export function fetchTheoryCategories(
    licenseCategory: string,
): Promise<TheoryCategory[]> {
    return apiFetch(
        `/api/v1/theory/categories/?license_category=${encodeURIComponent(
            licenseCategory,
        )}`,
    ).then((data) => z.array(theoryCategorySchema).parse(data));
}

// GET /api/v1/theory/categories/{categoryId}/questions/ (feedback mode).
export function fetchCategoryQuestions(
    categoryId: string,
    licenseCategory: string,
): Promise<PracticeQuestion[]> {
    return apiFetch(
        `/api/v1/theory/categories/${encodeURIComponent(
            categoryId,
        )}/questions/?license_category=${encodeURIComponent(licenseCategory)}`,
    ).then(parseQuestions);
}

export function submitCategoryAnswer(
    categoryId: string,
    sourceQuestionId: string,
    selectedAnswer: AnswerKey,
    licenseCategory: string,
): Promise<PracticeAnswerResult> {
    return apiFetch(
        `/api/v1/theory/categories/${encodeURIComponent(
            categoryId,
        )}/questions/${encodeURIComponent(sourceQuestionId)}/answer/`,
        { method: 'POST', body: { selectedAnswer, licenseCategory } },
    ).then(parseAnswerResult);
}

// The exam clock is server-authoritative: every payload carries ISO timestamps, the
// client renders a countdown off them and force-submits on timeout so the session
// never stalls. Creation is quota-gated rather than subscription-gated.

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
): Promise<ExamSession> {
    return apiFetch('/api/v1/theory/exam-sessions/', {
        method: 'POST',
        body: { licenseCategory },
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

// GET /api/v1/theory/public/catalog/ (backend TheoryCatalogAttributionSerializer).
// One sentence naming the source of the questions (LEGAL-06). Built by the
// backend so this app and the web say the same thing, and open to everyone,
// because an attribution only signed-in people can read is not an attribution.
const catalogAttributionSchema = z.object({ attribution: z.string().min(1) });

export async function fetchCatalogAttribution(): Promise<string | null> {
    try {
        const data = await apiFetch('/api/v1/theory/public/catalog/');
        return catalogAttributionSchema.parse(data).attribution;
    } catch (error) {
        // No published release means a deployment with no questions, so there is
        // nothing to attribute and the line simply does not appear.
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
    }
}
