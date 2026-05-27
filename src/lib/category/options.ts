import type { SelectOption } from '@/components/select';

import type { LicenseCategory } from './schemas';

/**
 * Build select options using only the category code as a label.
 */
export const getLicenseCategoryCodeOptions = (
    categories: LicenseCategory[],
): SelectOption[] =>
    categories.map((category) => ({
        value: category.code,
        label: category.code,
    }));

/**
 * Build compact select options, matching legacy labels used in dashboard filters.
 */
export const getLicenseCategoryShortOptions = (
    categories: LicenseCategory[],
): SelectOption[] =>
    categories.map((category) => ({
        value: category.code,
        label: `Kat. ${category.code}`,
    }));

/**
 * Build user-facing select options using the full category name.
 */
export const getLicenseCategoryNameOptions = (
    categories: LicenseCategory[],
): SelectOption[] =>
    categories.map((category) => ({
        value: category.code,
        label: category.name,
    }));
