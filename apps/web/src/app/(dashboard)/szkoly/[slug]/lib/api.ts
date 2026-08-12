import 'server-only';

import { cache } from 'react';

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
import {
    api,
    query,
    queryOrForbidden,
    type Forbidden,
    type QueryParamValue,
} from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    buildOperationsInboxParams,
    type OperationsInboxParams,
} from '../operacje/lib/operationsInboxParams';
import {
    rawOperationsInboxResponseSchema,
    type OperationsInboxResponse,
} from '../operacje/lib/operationsInboxSchemas';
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
    buildLessonParams,
    type SchoolLessonsParams,
} from './lesson-api-params';
import { schoolDetails, type SchoolDetails } from './schemas';

const EMPTY_LESSONS_RESPONSE: DrivingLessonListResponse = {
    items: [],
    totalCount: 0,
};

/**
 * The school behind the current route, fetched once per render.
 *
 * Wrapped in `cache` because the layout and the page both need it, and both run
 * in the same pass: the audit of 2026-08-07 measured this as the only request
 * Drively still made twice for one view. Next's own fetch memoisation does not
 * catch it, because `api.get` stamps each call with a fresh correlation id and
 * that makes the two requests non-identical.
 */
export const getWorkSchoolDetails = cache(
    async (uuid: string): Promise<SchoolDetails | null> => {
        return query(
            schoolsApiPaths.membership.format({ schoolSlug: uuid }),
            schoolDetails,
            { nullableStatuses: [401, 403, 404] },
        );
    },
);

export const getSchoolDashboard = async (
    uuid: string,
): Promise<SchoolDashboardData | null> => {
    return query(
        schoolsApiPaths.membershipDashboard.format({ schoolSlug: uuid }),
        rawSchoolDashboardSchema,
        { nullableStatuses: [401, 403, 404] },
    );
};

// A 403 comes back as FORBIDDEN rather than an empty inbox: an instructor
// without the office capability must see "no access", not the lie "no cases"
// (L26-DS-04).
export const getSchoolOperationsInbox = async (
    uuid: string,
    params: OperationsInboxParams = {},
): Promise<OperationsInboxResponse | Forbidden | null> => {
    return queryOrForbidden(
        schoolsApiPaths.membershipOperationsInbox.format({ schoolSlug: uuid }),
        rawOperationsInboxResponseSchema,
        {
            nullableStatuses: [404],
            params: buildOperationsInboxParams(params),
        },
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
        schoolsApiPaths.membershipCalendarRange.format({ schoolSlug: uuid }),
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
            schoolSlug: uuid,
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
        schoolsApiPaths.membershipLessons.format({ schoolSlug: uuid }),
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
            schoolSlug: uuid,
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
            schoolSlug: uuid,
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
            schoolSlug: uuid,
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
            schoolSlug: uuid,
            lessonUuid,
        }),
        rawLessonDocumentationAuditLogResponseSchema,
        { nullableStatuses: [401, 403, 404] },
    );
};

// Same as the documentation card below: the lesson print page has no
// capability gate, so a 403 comes back as FORBIDDEN instead of blending into
// a 404.
export const getSchoolLessonDocumentationExportPayload = async (
    uuid: string,
    lessonUuid: string,
): Promise<LessonDocumentationExportPayload | Forbidden | null> => {
    return queryOrForbidden(
        schoolsApiPaths.membershipLessonDocumentationExport.format({
            schoolSlug: uuid,
            lessonUuid,
        }),
        rawLessonDocumentationExportPayloadSchema,
        // 400 is the backend's "lesson not finished, nothing to export yet"; like
        // 404 it means there is no documentation payload, so the page shows its
        // empty state instead of throwing into the route error boundary.
        { nullableStatuses: [400, 404] },
    );
};

// The print page has no capability gate, the API's 403 is the only barrier
// here, so it must come back as FORBIDDEN rather than blend into "does not
// exist" (L26-DS-04 s2).
export const getSchoolEnrollmentDocumentationCard = async (
    uuid: string,
    enrollmentUuid: string,
): Promise<EnrollmentDocumentationCardResponse | Forbidden | null> => {
    return queryOrForbidden(
        schoolsApiPaths.membershipStudentDocumentationCard.format({
            schoolSlug: uuid,
            enrollmentUuid,
        }),
        rawEnrollmentDocumentationCardResponseSchema,
        { nullableStatuses: [404] },
    );
};

export const getSchoolLessonDocumentationAmendments = async (
    uuid: string,
    lessonUuid: string,
): Promise<LessonEntryAmendmentListResponse | null> => {
    return query(
        schoolsApiPaths.membershipLessonDocumentationAmendments.format({
            schoolSlug: uuid,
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
            schoolSlug: uuid,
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
            schoolSlug: uuid,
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
            schoolSlug: uuid,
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
        schoolSlug: uuid,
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
            schoolSlug: uuid,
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
            schoolSlug: uuid,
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
            schoolSlug: uuid,
            lessonUuid,
        }),
        'Nie udało się zablokować wpisu oficjalnego.',
    );
};

export const getSchoolAvailability = async (
    uuid: string,
): Promise<SchoolAvailability | null> => {
    return query(
        schoolsApiPaths.membershipAvailability.format({ schoolSlug: uuid }),
        rawSchoolAvailabilitySchema,
        { nullableStatuses: [401, 403, 404] },
    );
};

export const getMyInstructorAvailability = async (
    uuid: string,
): Promise<InstructorAvailabilityProfile | null> => {
    return query(
        schoolsApiPaths.membershipOwnAvailability.format({ schoolSlug: uuid }),
        rawInstructorAvailabilityProfileSchema,
        { nullableStatuses: [401, 403, 404] },
    );
};
