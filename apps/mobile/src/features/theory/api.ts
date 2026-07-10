import { z } from 'zod';

import { ApiError, apiFetch } from '@/lib/api/client';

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
export const theorySummarySchema = z.object({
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
export const EMPTY_THEORY_SUMMARY: TheorySummary = {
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
export const theoryAccessSchema = z.object({
    hasTheoryAccess: z.boolean(),
    hasPremiumAccess: z.boolean(),
    freeExamAttemptsPerDay: z.number().int().nonnegative(),
    freeExamAttemptsRemainingToday: z.number().int().nonnegative(),
    canCreateExamSession: z.boolean(),
});

export type TheoryAccess = z.infer<typeof theoryAccessSchema>;

// Fully-locked fallback (same as the web): on an unreachable access endpoint we
// show the paywall rather than risk unlocking paid features by accident.
export const LOCKED_THEORY_ACCESS: TheoryAccess = {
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
export const examAttemptSchema = z.object({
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
