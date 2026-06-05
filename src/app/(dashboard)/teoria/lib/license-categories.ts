import 'server-only';

import { z } from 'zod';

import { query } from '@/server';
import { theoryApiPaths } from '@/server/api-paths/theory';

import type { TheoryLicenseCategory } from './license-category-types';
import {
    DEFAULT_THEORY_LICENSE_CATEGORY,
    readTheoryLicenseCategoryFromSearchParams,
} from './license-category-url';

const theoryLicenseCategorySchema = z.object({
    code: z.string().min(1),
    name: z.string().min(1),
    order: z.number().int().nonnegative(),
});

const theoryLicenseCategoryListSchema = z.array(theoryLicenseCategorySchema);

export const getTheoryLicenseCategories = async (): Promise<
    TheoryLicenseCategory[]
> => {
    return query(
        theoryApiPaths.licenseCategories.format(),
        theoryLicenseCategoryListSchema,
        {
            fallback: [],
            fallbackStatuses: [401, 403, 404],
        },
    );
};

export const resolveTheoryLicenseCategoryCode = (
    requestedCode: string | undefined,
    licenseCategories: TheoryLicenseCategory[],
): string => {
    const normalizedCode = requestedCode?.trim().toUpperCase();
    const allowedCodes = new Set(
        licenseCategories.map((category) => category.code),
    );

    if (normalizedCode && allowedCodes.has(normalizedCode)) {
        return normalizedCode;
    }

    if (allowedCodes.has(DEFAULT_THEORY_LICENSE_CATEGORY)) {
        return DEFAULT_THEORY_LICENSE_CATEGORY;
    }

    return licenseCategories[0]?.code ?? DEFAULT_THEORY_LICENSE_CATEGORY;
};

export const resolveTheoryLicenseCategoryCodeFromSearchParams = (
    searchParams: Record<string, string | string[] | undefined>,
    licenseCategories: TheoryLicenseCategory[],
): string =>
    resolveTheoryLicenseCategoryCode(
        readTheoryLicenseCategoryFromSearchParams(searchParams),
        licenseCategories,
    );
