import 'server-only';

import {
    api,
    query,
    queryOrForbidden,
    queryRequired,
    type Forbidden,
} from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import { readMutation, type MutationResult } from '@/server/read-mutation';

import {
    rawFinanceOverviewSchema,
    rawFinanceSettlementDetailSchema,
    type FinanceOverview,
    type FinanceSettlementDetail,
} from './schemas';
import type { InstructorRateInput } from './schemas/instructor-rate';
import {
    rawInstructorSettlementsSchema,
    type InstructorSettlements,
} from './schemas/instructor-settlement';
import {
    rawManagerialFinanceSchema,
    type ManagerialFinance,
} from './schemas/managerial';
import {
    rawSellerAccountSchema,
    type SellerAccount,
} from './schemas/seller-account';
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
        { nullableStatuses: [404] },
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
    // Payouts belong to the whole school, so a narrower reach is refused. A school with no
    // seller account gets its starting state, so 403 is the only answer that is not data.
    return queryOrForbidden(
        schoolsApiPaths.membershipFinanceSettlement.format({ schoolSlug }),
        rawFinanceSettlementDetailSchema,
        { nullableStatuses: [] },
    );
};

export const getSchoolInstructorSettlements = async (
    schoolSlug: string,
    period: { dateFrom: string; dateTo: string },
): Promise<InstructorSettlements | Forbidden | null> => {
    // This card is the whole content of the payouts page, so a refusal must
    // reach the screen as a forbidden state rather than an empty page: 403 comes
    // back as FORBIDDEN, only genuine 401/404 dissolve into null.
    return queryOrForbidden(
        schoolsApiPaths.membershipInstructorSettlements.format({ schoolSlug }),
        rawInstructorSettlementsSchema,
        {
            // An empty date leaves the backend's default, the current month.
            params: {
                ...(period.dateFrom ? { dateFrom: period.dateFrom } : {}),
                ...(period.dateTo ? { dateTo: period.dateTo } : {}),
            },
            nullableStatuses: [404],
        },
    );
};

export const setSchoolInstructorHourlyRate = async (
    input: InstructorRateInput,
): Promise<MutationResult<'saved'>> => {
    const response = await api.post(
        schoolsApiPaths.membershipInstructorSettlements.format({
            schoolSlug: input.schoolSlug,
        }),
        {
            instructorUuid: input.instructorUuid,
            hourlyRate:
                input.hourlyRate === '' ? null : Number(input.hourlyRate),
        },
    );

    return readMutation(response, {
        key: 'saved',
        fallbackMessage: 'Nie udało się zapisać stawki.',
        failureCode: 'SCHOOL_INSTRUCTOR_RATE_FAILED',
    });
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
        { nullableStatuses: [403, 404] },
    );
};
