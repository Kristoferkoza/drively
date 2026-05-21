import 'server-only';

import { query } from '@/server';
import {
    rawLicenseCategoriesSchema,
    type LicenseCategory,
} from '@/lib/category';

export const getLicenseCategories = async (): Promise<LicenseCategory[]> => {
    return (await query('/api/v1/licensing/categories/', rawLicenseCategoriesSchema)) ?? [];
};
