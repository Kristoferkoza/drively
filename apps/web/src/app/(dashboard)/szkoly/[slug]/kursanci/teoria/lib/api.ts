import 'server-only';

import { api, query, queryRequired } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import { readMutation, type MutationResult } from '@/server/read-mutation';

import {
    rawTheoryInstructorOptionsResponseSchema,
    rawTheorySessionDetailSchema,
    rawTheorySessionListResponseSchema,
    type TheoryInstructorOption,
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
        { nullableStatuses: [403, 404] },
    );
};

export const getSchoolTheoryInstructorOptions = async (
    schoolSlug: string,
): Promise<TheoryInstructorOption[] | null> => {
    return query(
        schoolsApiPaths.membershipTheorySessionInstructors.format({
            schoolSlug,
        }),
        rawTheoryInstructorOptionsResponseSchema,
        { nullableStatuses: [403, 404] },
    );
};

export interface TheorySessionCreateInput {
    topic: string;
    location: string;
    startsAt: string;
    endsAt: string;
    notes?: string;
    instructorUuid?: string | null;
    branchUuid?: string | null;
}

export const createSchoolTheorySession = async (
    schoolSlug: string,
    input: TheorySessionCreateInput,
): Promise<MutationResult<'scheduled'>> => {
    const response = await api.post(
        schoolsApiPaths.membershipTheorySessions.format({ schoolSlug }),
        input,
    );

    return readMutation(response, {
        key: 'scheduled',
        fallbackMessage: 'Nie udało się zaplanować zajęć teoretycznych.',
        failureCode: 'SCHOOL_THEORY_SESSION_CREATE_FAILED',
    });
};

export interface TheoryAttendanceInput {
    entries: { enrollmentUuid: string; status: string; note?: string }[];
}

export const saveSchoolTheoryAttendance = async (
    schoolSlug: string,
    sessionUuid: string,
    input: TheoryAttendanceInput,
): Promise<MutationResult<'saved'>> => {
    const response = await api.put(
        schoolsApiPaths.membershipTheorySession.format({
            schoolSlug,
            sessionUuid,
        }),
        input,
    );

    return readMutation(response, {
        key: 'saved',
        fallbackMessage: 'Nie udało się zapisać obecności.',
        failureCode: 'SCHOOL_THEORY_ATTENDANCE_SAVE_FAILED',
    });
};
