import 'server-only';

import { query } from '@/server';
import { licensingApiPaths } from '@/server/api-paths/licensing';
import { publicQuery } from '@/server/public-api';

import { rawLicenseCategoriesSchema, type LicenseCategory } from './schemas';

/**
 * Fetch license categories from the backend licensing API.
 * Runtime application screens should use this helper instead of static fixtures.
 */
export const getLicenseCategories = async (): Promise<LicenseCategory[]> => {
    return query(
        licensingApiPaths.categories.format(),
        rawLicenseCategoriesSchema,
        {
            fallback: [],
            fallbackStatuses: [401, 403, 404],
        },
    );
};

/**
 * The same list for a visitor with no session.
 *
 * The endpoint is `AllowAny`, so the public catalogue can offer the category
 * filter instead of showing an empty select. Eligibility comes back as the
 * anonymous answer, which is what an anonymous visitor should see: the whole
 * catalogue, with nothing pre-refused on their behalf.
 */
export const getPublicLicenseCategories = async (): Promise<
    LicenseCategory[]
> => {
    return (
        (await publicQuery(
            licensingApiPaths.categories.format(),
            rawLicenseCategoriesSchema,
        )) ?? []
    );
};
