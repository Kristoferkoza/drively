import 'server-only';

import { throwApiErrorResponse } from '@/lib/api-errors';
import {
    rawInstructorAvailabilityProfileSchema,
    rawSchoolAvailabilitySchema,
    type InstructorAvailabilityProfile,
    type SchoolAvailability,
} from '@/lib/availability';
import {
    rawEnrollmentDocumentationCardResponseSchema,
    rawLessonDocumentationAuditLogResponseSchema,
    rawLessonDocumentationExportPayloadSchema,
    rawLessonDocumentationSchema,
    rawLessonEntryAmendmentListResponseSchema,
    rawLessonEntryAmendmentSchema,
    type EnrollmentDocumentationCardResponse,
    type LessonDocumentation,
    type LessonDocumentationAuditLogResponse,
    type LessonDocumentationExportPayload,
    type LessonDocumentationUpdatePayload,
    type LessonEntryAmendment,
    type LessonEntryAmendmentCreatePayload,
    type LessonEntryAmendmentListResponse,
    type LessonEntryAmendmentResolutionPayload,
    type LessonOfficialEntrySignaturePayload,
} from '@/lib/lesson/documentation-schemas';
import {
    rawDrivingLessonListResponseSchema,
    rawLessonAvailableSlotsResponseSchema,
    rawLessonSchedulingOptionsSchema,
    type DrivingLessonListResponse,
    type LessonAvailableSlotsResponse,
    type LessonSchedulingOptions,
} from '@/lib/lesson/schemas';
import { api, query, type QueryParamValue } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    rawSchoolCalendarInstructorPreferencesSchema,
    rawSchoolCalendarRangeSchema,
    type SchoolCalendarInstructorPreferences,
    type SchoolCalendarRange,
} from './calendar-schemas';
import {
    rawSchoolDashboardSchema,
    type SchoolDashboardData,
} from './dashboard-schemas';
import {
    rawOperationsInboxResponseSchema,
    type OperationsInboxResponse,
} from '../operacje/lib/operationsInboxSchemas';
import { schoolDetails, type SchoolDetails } from './schemas';

const EMPTY_LESSONS_RESPONSE: DrivingLessonListResponse = {
    items: [],
    totalCount: 0,
};

export const getWorkSchoolDetails = async (
    uuid: string,
): Promise<SchoolDetails | null> => {
    return query(
        schoolsApiPaths.membership.format({ schoolUuid: uuid }),
        schoolDetails,
        { nullableStatuses: [401, 403, 404] },
    );
};

export const getSchoolDashboard = async (
    uuid: string,
): Promise<SchoolDashboardData | null> => {
    return query(
        schoolsApiPaths.membershipDashboard.format({ schoolUuid: uuid }),
        rawSchoolDashboardSchema,
        { nullableStatuses: [401, 403, 404] },
    );
};

export const getSchoolOperationsInbox = async (
    uuid: string,
): Promise<OperationsInboxResponse | null> => {
    return query(
        schoolsApiPaths.membershipOperationsInbox.format({ schoolUuid: uuid }),
        rawOperationsInboxResponseSchema,
        { nullableStatuses: [401, 403, 404] },
    );
};

interface SchoolCalendarRangeParams {
    dateFrom: string;
    dateTo: string;
    instructorUuid?: string;
}

interface InstructorPreferencesParams {
    instructorUuid?: string;
}

interface SchoolLessonsParams {
    status?: string | string[];
    scope?: 'upcoming' | 'past';
    search?: string;
    term?: string;
    category?: string;
    enrollmentUuid?: string;
    drivingHourBalanceUuid?: string;
    limit?: number;
    offset?: number;
}

interface SchoolLessonAvailableSlotsParams {
    instructorUuid: string;
    dateFrom: string;
    dateTo?: string;
    durationMinutes?: number;
    stepMinutes?: number;
    vehicleUuid?: string;
    enrollmentUuid?: string;
    drivingHourBalanceUuid?: string;
}

const buildCalendarRangeParams = (params: SchoolCalendarRangeParams) =>
    ({
        dateFrom: params.dateFrom,
        dateTo: params.dateTo,
        instructorUuid: params.instructorUuid,
    }) satisfies Record<string, QueryParamValue | QueryParamValue[]>;

const buildInstructorPreferencesParams = (
    params: InstructorPreferencesParams = {},
) =>
    ({
        instructorUuid: params.instructorUuid,
    }) satisfies Record<string, QueryParamValue | QueryParamValue[]>;

const buildLessonParams = (params: SchoolLessonsParams) =>
    ({
        status: params.status,
        scope: params.scope,
        szukaj: params.search,
        termin: params.term,
        kategoria: params.category,
        enrollmentUuid: params.enrollmentUuid,
        drivingHourBalanceUuid: params.drivingHourBalanceUuid,
        limit: params.limit,
        offset: params.offset,
    }) satisfies Record<string, QueryParamValue | QueryParamValue[]>;

const buildLessonAvailableSlotsParams = (
    params: SchoolLessonAvailableSlotsParams,
) =>
    ({
        instructorUuid: params.instructorUuid,
        dateFrom: params.dateFrom,
        dateTo: params.dateTo,
        durationMinutes: params.durationMinutes,
        stepMinutes: params.stepMinutes,
        vehicleUuid: params.vehicleUuid,
        enrollmentUuid: params.enrollmentUuid,
        drivingHourBalanceUuid: params.drivingHourBalanceUuid,
    }) satisfies Record<string, QueryParamValue | QueryParamValue[]>;

export const getSchoolCalendarRange = async (
    uuid: string,
    params: SchoolCalendarRangeParams,
): Promise<SchoolCalendarRange | null> => {
    return query(
        schoolsApiPaths.membershipCalendarRange.format({ schoolUuid: uuid }),
        rawSchoolCalendarRangeSchema,
        {
            params: buildCalendarRangeParams(params),
            nullableStatuses: [401, 403, 404],
        },
    );
};

export const getSchoolCalendarInstructorPreferences = async (
    uuid: string,
    params: InstructorPreferencesParams = {},
): Promise<SchoolCalendarInstructorPreferences | null> => {
    return query(
        schoolsApiPaths.membershipCalendarInstructorPreferences.format({
            schoolUuid: uuid,
        }),
        rawSchoolCalendarInstructorPreferencesSchema,
        {
            params: buildInstructorPreferencesParams(params),
            nullableStatuses: [401, 403, 404],
        },
    );
};

export const getSchoolLessons = async (
    uuid: string,
    params: SchoolLessonsParams = {},
): Promise<DrivingLessonListResponse> => {
    return query(
        schoolsApiPaths.membershipLessons.format({ schoolUuid: uuid }),
        rawDrivingLessonListResponseSchema,
        {
            params: buildLessonParams(params),
            fallback: EMPTY_LESSONS_RESPONSE,
            fallbackStatuses: [401, 403, 404],
        },
    );
};

export const getSchoolLessonSchedulingOptions = async (
    uuid: string,
    category?: string,
): Promise<LessonSchedulingOptions | null> => {
    return query(
        schoolsApiPaths.membershipLessonOptions.format({
            schoolUuid: uuid,
        }),
        rawLessonSchedulingOptionsSchema,
        {
            params: category ? { category } : undefined,
            nullableStatuses: [401, 403, 404],
        },
    );
};

export const getSchoolLessonAvailableSlots = async (
    uuid: string,
    params: SchoolLessonAvailableSlotsParams,
): Promise<LessonAvailableSlotsResponse | null> => {
    return query(
        schoolsApiPaths.membershipLessonAvailableSlots.format({
            schoolUuid: uuid,
        }),
        rawLessonAvailableSlotsResponseSchema,
        {
            params: buildLessonAvailableSlotsParams(params),
            nullableStatuses: [401, 403, 404],
        },
    );
};

export const getSchoolLessonDocumentation = async (
    uuid: string,
    lessonUuid: string,
): Promise<LessonDocumentation | null> => {
    return query(
        schoolsApiPaths.membershipLessonDocumentation.format({
            schoolUuid: uuid,
            lessonUuid,
        }),
        rawLessonDocumentationSchema,
        { nullableStatuses: [401, 403, 404] },
    );
};

export const getSchoolLessonDocumentationAuditLog = async (
    uuid: string,
    lessonUuid: string,
): Promise<LessonDocumentationAuditLogResponse | null> => {
    return query(
        schoolsApiPaths.membershipLessonDocumentationAuditLog.format({
            schoolUuid: uuid,
            lessonUuid,
        }),
        rawLessonDocumentationAuditLogResponseSchema,
        { nullableStatuses: [401, 403, 404] },
    );
};

export const getSchoolLessonDocumentationExportPayload = async (
    uuid: string,
    lessonUuid: string,
): Promise<LessonDocumentationExportPayload | null> => {
    return query(
        schoolsApiPaths.membershipLessonDocumentationExport.format({
            schoolUuid: uuid,
            lessonUuid,
        }),
        rawLessonDocumentationExportPayloadSchema,
        { nullableStatuses: [401, 403, 404] },
    );
};

export const getSchoolEnrollmentDocumentationCard = async (
    uuid: string,
    enrollmentUuid: string,
): Promise<EnrollmentDocumentationCardResponse | null> => {
    return query(
        schoolsApiPaths.membershipStudentDocumentationCard.format({
            schoolUuid: uuid,
            enrollmentUuid,
        }),
        rawEnrollmentDocumentationCardResponseSchema,
        { nullableStatuses: [401, 403, 404] },
    );
};

export const getSchoolLessonDocumentationAmendments = async (
    uuid: string,
    lessonUuid: string,
): Promise<LessonEntryAmendmentListResponse | null> => {
    return query(
        schoolsApiPaths.membershipLessonDocumentationAmendments.format({
            schoolUuid: uuid,
            lessonUuid,
        }),
        rawLessonEntryAmendmentListResponseSchema,
        { nullableStatuses: [401, 403, 404] },
    );
};

export const requestSchoolLessonDocumentationAmendment = async (
    uuid: string,
    lessonUuid: string,
    payload: LessonEntryAmendmentCreatePayload,
): Promise<LessonEntryAmendment> => {
    const path = schoolsApiPaths.membershipLessonDocumentationAmendments.format(
        {
            schoolUuid: uuid,
            lessonUuid,
        },
    );
    const response = await api.post(path, payload);

    if (!response.ok) {
        await throwApiErrorResponse(
            response,
            'Nie udało się zgłosić korekty dokumentacji lekcji.',
        );
    }

    const raw = (await response.json()) as unknown;
    return rawLessonEntryAmendmentSchema.parse(raw);
};

const resolveSchoolLessonDocumentationAmendment = async (
    path: string,
    payload: LessonEntryAmendmentResolutionPayload,
    errorMessage: string,
): Promise<LessonEntryAmendment> => {
    const response = await api.post(path, payload);

    if (!response.ok) {
        await throwApiErrorResponse(response, errorMessage);
    }

    const raw = (await response.json()) as unknown;
    return rawLessonEntryAmendmentSchema.parse(raw);
};

export const approveSchoolLessonDocumentationAmendment = async (
    uuid: string,
    lessonUuid: string,
    amendmentUuid: string,
    payload: LessonEntryAmendmentResolutionPayload,
): Promise<LessonEntryAmendment> => {
    return resolveSchoolLessonDocumentationAmendment(
        schoolsApiPaths.membershipLessonDocumentationAmendmentApprove.format({
            schoolUuid: uuid,
            lessonUuid,
            amendmentUuid,
        }),
        payload,
        'Nie udało się zatwierdzić korekty dokumentacji lekcji.',
    );
};

export const rejectSchoolLessonDocumentationAmendment = async (
    uuid: string,
    lessonUuid: string,
    amendmentUuid: string,
    payload: LessonEntryAmendmentResolutionPayload,
): Promise<LessonEntryAmendment> => {
    return resolveSchoolLessonDocumentationAmendment(
        schoolsApiPaths.membershipLessonDocumentationAmendmentReject.format({
            schoolUuid: uuid,
            lessonUuid,
            amendmentUuid,
        }),
        payload,
        'Nie udało się odrzucić korekty dokumentacji lekcji.',
    );
};

export const updateSchoolLessonDocumentation = async (
    uuid: string,
    lessonUuid: string,
    payload: LessonDocumentationUpdatePayload,
): Promise<LessonDocumentation> => {
    const path = schoolsApiPaths.membershipLessonDocumentation.format({
        schoolUuid: uuid,
        lessonUuid,
    });
    const response = await api.patch(path, payload);

    if (!response.ok) {
        await throwApiErrorResponse(
            response,
            'Nie udało się zapisać dokumentacji lekcji.',
        );
    }

    const raw = (await response.json()) as unknown;
    return rawLessonDocumentationSchema.parse(raw);
};

const postLessonDocumentationAction = async (
    path: string,
    errorMessage: string,
    payload?: LessonOfficialEntrySignaturePayload,
): Promise<LessonDocumentation> => {
    const response = await api.post(path, payload ?? {});

    if (!response.ok) {
        await throwApiErrorResponse(response, errorMessage);
    }

    const raw = (await response.json()) as unknown;
    return rawLessonDocumentationSchema.parse(raw);
};

export const signSchoolLessonDocumentationAsInstructor = async (
    uuid: string,
    lessonUuid: string,
    payload: LessonOfficialEntrySignaturePayload,
): Promise<LessonDocumentation> => {
    return postLessonDocumentationAction(
        schoolsApiPaths.membershipLessonDocumentationSignInstructor.format({
            schoolUuid: uuid,
            lessonUuid,
        }),
        'Nie udało się podpisać wpisu jako instruktor.',
        payload,
    );
};

export const confirmSchoolLessonDocumentationStudentSignature = async (
    uuid: string,
    lessonUuid: string,
    payload: LessonOfficialEntrySignaturePayload,
): Promise<LessonDocumentation> => {
    return postLessonDocumentationAction(
        schoolsApiPaths.membershipLessonDocumentationSignStudent.format({
            schoolUuid: uuid,
            lessonUuid,
        }),
        'Nie udało się potwierdzić podpisu kursanta.',
        payload,
    );
};

export const lockSchoolLessonDocumentation = async (
    uuid: string,
    lessonUuid: string,
): Promise<LessonDocumentation> => {
    return postLessonDocumentationAction(
        schoolsApiPaths.membershipLessonDocumentationLock.format({
            schoolUuid: uuid,
            lessonUuid,
        }),
        'Nie udało się zablokować wpisu oficjalnego.',
    );
};

export const getSchoolAvailability = async (
    uuid: string,
): Promise<SchoolAvailability | null> => {
    return query(
        schoolsApiPaths.membershipAvailability.format({ schoolUuid: uuid }),
        rawSchoolAvailabilitySchema,
        { nullableStatuses: [401, 403, 404] },
    );
};

export const getMyInstructorAvailability = async (
    uuid: string,
): Promise<InstructorAvailabilityProfile | null> => {
    return query(
        schoolsApiPaths.membershipOwnAvailability.format({ schoolUuid: uuid }),
        rawInstructorAvailabilityProfileSchema,
        { nullableStatuses: [401, 403, 404] },
    );
};
