import 'server-only';

import { query } from '@/server';
import { licensingApiPaths } from '@/server/api-paths/licensing';
import { publicQuery } from '@/server/public-api';

import { rawLicenseCategoriesSchema, type LicenseCategory } from './schemas';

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

// The endpoint is `AllowAny`, so the public catalogue offers the filter rather
// than an empty select. Eligibility comes back as the anonymous answer, which is
// the whole catalogue with nothing pre-refused.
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
