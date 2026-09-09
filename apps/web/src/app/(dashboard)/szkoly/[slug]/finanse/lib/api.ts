import 'server-only';

import {
    api,
    query,
    queryOrForbidden,
    queryRequired,
    type Forbidden,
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

export const getSchoolFinances = async (
    schoolSlug: string,
    params: SchoolFinanceParams = {},
): Promise<FinanceOverview> => {
    return queryRequired(
        schoolsApiPaths.membershipFinances.format({ schoolSlug }),
        rawFinanceOverviewSchema,
        { params },
    );
};

export const getSchoolManagerialFinance = async (
    schoolSlug: string,
): Promise<ManagerialFinance | Forbidden | null> =>
    // This report needs the reach of the whole school, so its refusal stays
    // inside its own panel: read as required it would take down the payments
    // list, which is exactly what a branch-scoped member may see.
    queryOrForbidden(
        schoolsApiPaths.membershipFinancesManagerial.format({ schoolSlug }),
        rawManagerialFinanceSchema,
        { nullableStatuses: [401, 404] },
    );

export const getSchoolFinancesCsv = async (
    schoolSlug: string,
    params: SchoolFinanceParams = {},
): Promise<Response> =>
    api.get(
        schoolsApiPaths.membershipFinancesExport.format({ schoolSlug }),
        params,
    );

export const getSchoolFinanceSettlement = async (
    schoolSlug: string,
): Promise<FinanceSettlementDetail | Forbidden | null> => {
    // These payouts belong to the whole school, so a member of narrower reach
    // is refused and the page says why. `nullableStatuses: []` leaves 403 as
    // the only answer that is not data: the endpoint builds the seller account
    // it reads, so it has no missing case of its own.
    return queryOrForbidden(
        schoolsApiPaths.membershipFinanceSettlement.format({ schoolSlug }),
        rawFinanceSettlementDetailSchema,
        { nullableStatuses: [] },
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
