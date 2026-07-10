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
        if (
            error instanceof ApiError &&
            (error.status === 403 || error.status === 404)
        ) {
            return EMPTY_THEORY_SUMMARY;
        }
        throw error;
    }
}
