import 'server-only';

import { api, query, queryRequired } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    rawTheorySessionDetailSchema,
    rawTheorySessionListResponseSchema,
    type TheorySessionDetail,
    type TheorySessionListResponse,
} from './schemas';

export const getSchoolTheorySessions = async (
    schoolSlug: string,
    params: { limit?: number; offset?: number } = {},
): Promise<TheorySessionListResponse> => {
    return queryRequired(
        schoolsApiPaths.membershipTheorySessions.format({ schoolSlug }),
        rawTheorySessionListResponseSchema,
        { params: { limit: params.limit, offset: params.offset } },
    );
};

export const getSchoolTheorySession = async (
    schoolSlug: string,
    sessionUuid: string,
): Promise<TheorySessionDetail | null> => {
    return query(
        schoolsApiPaths.membershipTheorySession.format({
            schoolSlug,
            sessionUuid,
        }),
        rawTheorySessionDetailSchema,
        { nullableStatuses: [401, 403, 404] },
    );
};

export interface TheorySessionCreateInput {
    topic: string;
    location: string;
    startsAt: string;
    endsAt: string;
    notes?: string;
}

export const createSchoolTheorySession = async (
    schoolSlug: string,
    input: TheorySessionCreateInput,
): Promise<{ ok: boolean; message?: string }> => {
    const response = await api.post(
        schoolsApiPaths.membershipTheorySessions.format({ schoolSlug }),
        input,
    );

    if (response.ok) return { ok: true };

    const body = await response.json().catch(() => null);
    const detail =
        body && typeof body.detail === 'string' ? body.detail : undefined;
    return { ok: false, message: detail };
};

export interface TheoryAttendanceInput {
    entries: { enrollmentUuid: string; status: string; note?: string }[];
}

export const saveSchoolTheoryAttendance = async (
    schoolSlug: string,
    sessionUuid: string,
    input: TheoryAttendanceInput,
): Promise<{ ok: boolean; message?: string }> => {
    const response = await api.put(
        schoolsApiPaths.membershipTheorySession.format({
            schoolSlug,
            sessionUuid,
        }),
        input,
    );

    if (response.ok) return { ok: true };

    const body = await response.json().catch(() => null);
    const detail =
        body && typeof body.detail === 'string' ? body.detail : undefined;
    return { ok: false, message: detail };
};
