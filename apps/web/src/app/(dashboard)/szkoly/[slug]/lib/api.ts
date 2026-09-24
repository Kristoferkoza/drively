import 'server-only';

import { cache } from 'react';

import {
    rawInstructorAvailabilityProfileSchema,
    rawSchoolAvailabilitySchema,
    type InstructorAvailabilityProfile,
    type SchoolAvailability,
} from '@/lib/availability';
import {
    rawDrivingLessonListResponseSchema,
    rawLessonAvailableSlotsResponseSchema,
    rawLessonSchedulingOptionsSchema,
    type DrivingLessonListResponse,
    type LessonAvailableSlotsResponse,
    type LessonSchedulingOptions,
} from '@/lib/lesson/schemas';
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
} from '@/lib/lesson/schemas/documentation';
import { api, query, queryOrForbidden, type Forbidden } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import { readMutation, type MutationResult } from '@/server/read-mutation';

import {
    buildOperationsInboxParams,
    type OperationsInboxParams,
} from '../operacje/lib/operations-inbox-params';
import {
    rawOperationsInboxResponseSchema,
    type OperationsInboxResponse,
} from '../operacje/lib/schemas';
import {
    buildLessonParams,
    type SchoolLessonsParams,
} from './lesson-api-params';
import { schoolDetails, type SchoolDetails } from './schemas';
import {
    rawSchoolCalendarInstructorPreferencesSchema,
    rawSchoolCalendarRangeSchema,
    type SchoolCalendarInstructorPreferences,
    type SchoolCalendarRange,
} from './schemas/calendar';
import {
    rawSchoolDashboardSchema,
    type SchoolDashboardData,
} from './schemas/dashboard';

type AmendmentResult = MutationResult<'amendment', LessonEntryAmendment>;
type DocumentationResult = MutationResult<'documentation', LessonDocumentation>;

const EMPTY_LESSONS_RESPONSE: DrivingLessonListResponse = {
    items: [],
    totalCount: 0,
};

// Wrapped in `cache` because the layout and the page both need it in one pass.
// Next's own fetch memoisation does not catch it: `api.get` stamps each call with
// a fresh correlation id, which makes the two non-identical.
export const getWorkSchoolDetails = cache(
    async (uuid: string): Promise<SchoolDetails | null> => {
        return query(
            schoolsApiPaths.membership.format({ schoolSlug: uuid }),
            schoolDetails,
            { nullableStatuses: [403, 404] },
        );
    },
);

export const getSchoolDashboard = async (
    uuid: string,
): Promise<SchoolDashboardData | null> => {
    return query(
        schoolsApiPaths.membershipDashboard.format({ schoolSlug: uuid }),
        rawSchoolDashboardSchema,
        { nullableStatuses: [403, 404] },
    );
};

// A 403 comes back as FORBIDDEN rather than an empty inbox: an instructor
// without the office capability must see "no access", not the lie "no cases".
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

type SchoolCalendarRangeParams = {
    dateFrom: string;
    dateTo: string;
    instructorUuid?: string;
};

type InstructorPreferencesParams = {
    instructorUuid?: string;
};

type SchoolLessonAvailableSlotsParams = {
    instructorUuid: string;
    dateFrom: string;
    dateTo?: string;
    durationMinutes?: number;
    stepMinutes?: number;
    vehicleUuid?: string;
    enrollmentUuid?: string;
    drivingHourBalanceUuid?: string;
};

export const getSchoolCalendarRange = async (
    uuid: string,
    params: SchoolCalendarRangeParams,
): Promise<SchoolCalendarRange | Forbidden | null> => {
    // A refusal is not an absence. The backend turns down a reader whose access
    // reaches no instructor's calendar, and folding that into `null` gave them
    // "not found": neither that the page exists nor what their access is missing.
    return queryOrForbidden(
        schoolsApiPaths.membershipCalendarRange.format({ schoolSlug: uuid }),
        rawSchoolCalendarRangeSchema,
        {
            params,
            nullableStatuses: [404],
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
            params,
            nullableStatuses: [403, 404],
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
            fallbackStatuses: [403, 404],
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
            nullableStatuses: [403, 404],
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
            params,
            nullableStatuses: [403, 404],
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
        { nullableStatuses: [403, 404] },
    );
};

// The backend already tells 403 (missing the audit-log capability) apart from 404
// (lesson gone or in another school), so the read keeps that distinction instead
// of blending both into one message.
export const getSchoolLessonDocumentationAuditLog = async (
    uuid: string,
    lessonUuid: string,
): Promise<LessonDocumentationAuditLogResponse | Forbidden | null> => {
    return queryOrForbidden(
        schoolsApiPaths.membershipLessonDocumentationAuditLog.format({
            schoolSlug: uuid,
            lessonUuid,
        }),
        rawLessonDocumentationAuditLogResponseSchema,
        { nullableStatuses: [404] },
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
// exist" (s2).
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

// Same distinction as the audit log above: 403 for a missing correction
// capability, 404 for a lesson that is not in this school.
export const getSchoolLessonDocumentationAmendments = async (
    uuid: string,
    lessonUuid: string,
): Promise<LessonEntryAmendmentListResponse | Forbidden | null> => {
    return queryOrForbidden(
        schoolsApiPaths.membershipLessonDocumentationAmendments.format({
            schoolSlug: uuid,
            lessonUuid,
        }),
        rawLessonEntryAmendmentListResponseSchema,
        { nullableStatuses: [404] },
    );
};

export const requestSchoolLessonDocumentationAmendment = async (
    uuid: string,
    lessonUuid: string,
    payload: LessonEntryAmendmentCreatePayload,
): Promise<AmendmentResult> => {
    const path = schoolsApiPaths.membershipLessonDocumentationAmendments.format(
        {
            schoolSlug: uuid,
            lessonUuid,
        },
    );
    const response = await api.post(path, payload);

    return readMutation(response, {
        key: 'amendment',
        parse: (raw) => rawLessonEntryAmendmentSchema.parse(raw),
        fallbackMessage: 'Nie udało się zgłosić korekty dokumentacji lekcji.',
        failureCode: 'LESSON_DOCUMENTATION_AMENDMENT_FAILED',
    });
};

const resolveSchoolLessonDocumentationAmendment = async (
    path: string,
    payload: LessonEntryAmendmentResolutionPayload,
    errorMessage: string,
): Promise<AmendmentResult> => {
    const response = await api.post(path, payload);

    return readMutation(response, {
        key: 'amendment',
        parse: (raw) => rawLessonEntryAmendmentSchema.parse(raw),
        fallbackMessage: errorMessage,
        failureCode: 'LESSON_DOCUMENTATION_AMENDMENT_FAILED',
    });
};

export const approveSchoolLessonDocumentationAmendment = async (
    uuid: string,
    lessonUuid: string,
    amendmentUuid: string,
    payload: LessonEntryAmendmentResolutionPayload,
): Promise<AmendmentResult> => {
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
): Promise<AmendmentResult> => {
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
): Promise<DocumentationResult> => {
    const path = schoolsApiPaths.membershipLessonDocumentation.format({
        schoolSlug: uuid,
        lessonUuid,
    });
    const response = await api.patch(path, payload);

    return readMutation(response, {
        key: 'documentation',
        parse: (raw) => rawLessonDocumentationSchema.parse(raw),
        fallbackMessage: 'Nie udało się zapisać dokumentacji lekcji.',
        failureCode: 'LESSON_DOCUMENTATION_UPDATE_FAILED',
    });
};

const postLessonDocumentationAction = async (
    path: string,
    errorMessage: string,
    payload?: LessonOfficialEntrySignaturePayload,
): Promise<DocumentationResult> => {
    const response = await api.post(path, payload ?? {});

    return readMutation(response, {
        key: 'documentation',
        parse: (raw) => rawLessonDocumentationSchema.parse(raw),
        fallbackMessage: errorMessage,
        failureCode: 'LESSON_DOCUMENTATION_ACTION_FAILED',
    });
};

export const signSchoolLessonDocumentationAsInstructor = async (
    uuid: string,
    lessonUuid: string,
    payload: LessonOfficialEntrySignaturePayload,
): Promise<DocumentationResult> => {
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
): Promise<DocumentationResult> => {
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
): Promise<DocumentationResult> => {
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
        { nullableStatuses: [403, 404] },
    );
};

export const getMyInstructorAvailability = async (
    uuid: string,
): Promise<InstructorAvailabilityProfile | null> => {
    return query(
        schoolsApiPaths.membershipOwnAvailability.format({ schoolSlug: uuid }),
        rawInstructorAvailabilityProfileSchema,
        { nullableStatuses: [403, 404] },
    );
};
