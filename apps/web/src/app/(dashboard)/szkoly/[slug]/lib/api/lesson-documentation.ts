import 'server-only';

import {
    rawLessonDocumentationAuditLogResponseSchema,
    rawLessonDocumentationSchema,
    type LessonDocumentation,
    type LessonDocumentationAuditLogResponse,
    type LessonDocumentationUpdatePayload,
    type LessonOfficialEntrySignaturePayload,
} from '@/lib/lesson/schemas/documentation';
import {
    rawLessonEntryAmendmentListResponseSchema,
    rawLessonEntryAmendmentSchema,
    type LessonEntryAmendment,
    type LessonEntryAmendmentCreatePayload,
    type LessonEntryAmendmentListResponse,
    type LessonEntryAmendmentResolutionPayload,
} from '@/lib/lesson/schemas/documentation-amendments';
import {
    rawEnrollmentDocumentationCardResponseSchema,
    rawLessonDocumentationExportPayloadSchema,
    type EnrollmentDocumentationCardResponse,
    type LessonDocumentationExportPayload,
} from '@/lib/lesson/schemas/documentation-export';
import { api, query, queryOrForbidden, type Forbidden } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import { readMutation, type MutationResult } from '@/server/read-mutation';

type AmendmentResult = MutationResult<'amendment', LessonEntryAmendment>;

type DocumentationResult = MutationResult<'documentation', LessonDocumentation>;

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
        refusalStatuses: [400, 403, 404, 409],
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
