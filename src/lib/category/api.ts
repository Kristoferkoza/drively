import 'server-only';

import { query } from '@/server';

import { rawLicenseCategoriesSchema, type LicenseCategory } from './schemas';

/**
 * Fetch license categories from the backend licensing API.
 * Runtime application screens should use this helper instead of static fixtures.
 */
export const getLicenseCategories = async (): Promise<LicenseCategory[]> => {
    return (
        (await query(
            '/api/v1/licensing/categories/',
            rawLicenseCategoriesSchema,
        )) ?? []
    );
};
