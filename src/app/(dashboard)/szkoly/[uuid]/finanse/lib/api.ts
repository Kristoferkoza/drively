import 'server-only';

import { api, queryRequired, type QueryParams } from '@/server';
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
    return queryRequired(
        schoolsApiPaths.membershipFinances.format({ schoolUuid }),
        rawFinanceOverviewSchema,
        { params: buildSchoolFinanceParams(params) },
    );
};

export const getSchoolFinancesCsv = async (
    schoolUuid: string,
    params: SchoolFinanceParams = {},
): Promise<Response> =>
    api.get(
        schoolsApiPaths.membershipFinancesExport.format({ schoolUuid }),
        buildSchoolFinanceParams(params),
    );
