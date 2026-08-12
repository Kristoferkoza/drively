import 'server-only';

import {
    api,
    query,
    queryOrForbidden,
    queryRequired,
    type Forbidden,
    type QueryParams,
} from '@/server';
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
): Promise<InstructorSettlements | Forbidden | null> => {
    // This card is the whole content of the payouts page, so a refusal must
    // reach the screen as a forbidden state rather than an empty page: 403 comes
    // back as FORBIDDEN, only genuine 401/404 dissolve into null.
    return queryOrForbidden(
        schoolsApiPaths.membershipInstructorSettlements.format({ schoolSlug }),
        rawInstructorSettlementsSchema,
        { nullableStatuses: [401, 404] },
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
