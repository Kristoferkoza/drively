import 'server-only';

import { api, type QueryParams } from '@/server';

import {
    rawFinanceOverviewSchema,
    type FinanceOverview,
} from './schemas';

export interface SchoolFinanceParams {
    search?: string;
    category?: string;
    status?: string;
    dateFrom?: string;
    dateTo?: string;
}

const getFinancesPath = (schoolUuid: string) =>
    `/api/v1/schools/memberships/${schoolUuid}/finances/`;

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
        getFinancesPath(schoolUuid),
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
        `${getFinancesPath(schoolUuid)}export/`,
        buildSchoolFinanceParams(params),
    );
