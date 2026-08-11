import 'server-only';

import { api, query, queryRequired, type QueryParams } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    rawInstructorSettlementsSchema,
    type InstructorSettlements,
} from './instructorSettlementSchemas';
import {
    rawManagerialFinanceSchema,
    type ManagerialFinance,
} from './managerial-schemas';
import {
    rawFinanceOverviewSchema,
    rawFinanceSettlementDetailSchema,
    type FinanceOverview,
    type FinanceSettlementDetail,
} from './schemas';
import {
    rawSellerAccountSchema,
    type SellerAccount,
} from './seller-account-schemas';
import type { SchoolFinanceParams } from './types';

const buildSchoolFinanceParams = ({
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

export const getSchoolManagerialFinance = async (
    schoolSlug: string,
): Promise<ManagerialFinance> =>
    queryRequired(
        schoolsApiPaths.membershipFinancesManagerial.format({ schoolSlug }),
        rawManagerialFinanceSchema,
    );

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

export const getSchoolInstructorSettlements = async (
    schoolSlug: string,
): Promise<InstructorSettlements | null> => {
    return query(
        schoolsApiPaths.membershipInstructorSettlements.format({ schoolSlug }),
        rawInstructorSettlementsSchema,
        { nullableStatuses: [401, 403, 404] },
    );
};

export const getSchoolSellerAccount = async (
    schoolSlug: string,
): Promise<SellerAccount | null> => {
    // Null when the caller may read finances but the backend refuses this
    // endpoint: the card then simply does not appear, instead of the page dying
    // over a panel somebody has no business seeing.
    return query(
        schoolsApiPaths.membershipSellerAccount.format({ schoolSlug }),
        rawSellerAccountSchema,
        { nullableStatuses: [401, 403, 404] },
    );
};
