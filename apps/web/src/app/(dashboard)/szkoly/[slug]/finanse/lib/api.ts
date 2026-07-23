import 'server-only';

import { api, queryRequired, type QueryParams } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    rawFinanceOverviewSchema,
    rawFinanceSettlementDetailSchema,
    type FinanceOverview,
    type FinanceSettlementDetail,
} from './schemas';
import type { SchoolFinanceParams } from './types';

export const buildSchoolFinanceParams = ({
    search,
    category,
    status,
    dateFrom,
    dateTo,
    limit,
    offset,
}: SchoolFinanceParams): QueryParams => ({
    search,
    category,
    status,
    dateFrom,
    dateTo,
    limit,
    offset,
});

export const getSchoolFinances = async (
    schoolSlug: string,
    params: SchoolFinanceParams = {},
): Promise<FinanceOverview> => {
    return queryRequired(
        schoolsApiPaths.membershipFinances.format({ schoolSlug }),
        rawFinanceOverviewSchema,
        { params: buildSchoolFinanceParams(params) },
    );
};

export const getSchoolFinancesCsv = async (
    schoolSlug: string,
    params: SchoolFinanceParams = {},
): Promise<Response> =>
    api.get(
        schoolsApiPaths.membershipFinancesExport.format({ schoolSlug }),
        buildSchoolFinanceParams(params),
    );

export const getSchoolFinanceSettlement = async (
    schoolSlug: string,
): Promise<FinanceSettlementDetail> => {
    return queryRequired(
        schoolsApiPaths.membershipFinanceSettlement.format({ schoolSlug }),
        rawFinanceSettlementDetailSchema,
    );
};
