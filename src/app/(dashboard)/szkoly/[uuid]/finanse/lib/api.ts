import 'server-only';

import { api, type QueryParams } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import { rawFinanceOverviewSchema, type FinanceOverview } from './schemas';
import type { SchoolFinanceParams } from './types';

export const buildSchoolFinanceParams = ({
    search,
    category,
    status,
    dateFrom,
    dateTo,
}: SchoolFinanceParams): QueryParams => ({
    search,
    category,
    status,
    dateFrom,
    dateTo,
});

export const getSchoolFinances = async (
    schoolUuid: string,
    params: SchoolFinanceParams = {},
): Promise<FinanceOverview> => {
    const response = await api.get(
        schoolsApiPaths.membershipFinances.format({ schoolUuid }),
        buildSchoolFinanceParams(params),
    );

    if (!response.ok) {
        throw new Error('SCHOOL_FINANCES_FETCH_FAILED');
    }

    const raw = await response.json();
    return rawFinanceOverviewSchema.parse(raw);
};

export const getSchoolFinancesCsv = async (
    schoolUuid: string,
    params: SchoolFinanceParams = {},
): Promise<Response> =>
    api.get(
        schoolsApiPaths.membershipFinancesExport.format({ schoolUuid }),
        buildSchoolFinanceParams(params),
    );
