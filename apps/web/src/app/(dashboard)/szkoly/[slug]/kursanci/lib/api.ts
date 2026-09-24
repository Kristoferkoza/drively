import 'server-only';

import {
    rawCourseReadinessSchema,
    type CourseReadiness,
    type CourseReadinessUpdateInput,
} from '@/lib/course-readiness/schemas';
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
    rawSchoolPreferredInstructorQueueResponseSchema,
    rawSchoolStudentDetailSchema,
    rawSchoolStudentsResponseSchema,
    rawSchoolWaitingInstructorStudentsResponseSchema,
    rawStudentInstructorOptionsResponseSchema,
    type SchoolPreferredInstructorQueueResponse,
    type SchoolStudentDetail,
    type SchoolStudentsResponse,
    type SchoolWaitingInstructorStudentsResponse,
    type StudentInstructorAssignmentInput,
    type StudentInstructorOptionsResponse,
    type StudentInstructorProposalCancelInput,
    type StudentInstructorProposalInput,
} from './schemas';
import {
    rawCompletionCertificateStateSchema,
    type CompletionCertificateState,
} from './schemas/completion-certificate';
import {
    rawCompletionPackageSchema,
    type CompletionPackage,
} from './schemas/completion-package';
import {
    rawCourseClosureStateSchema,
    type CourseClosureState,
} from './schemas/course-closure';
import {
    rawDocumentBulkExportSchema,
    type DocumentBulkExport,
} from './schemas/document-bulk-export';
import type {
    StudentEnrollmentCreateInput,
    StudentTheoryAccessInput,
} from './schemas/enrollment';
import {
    normalizeAmountInput,
    rawCourseInstallmentSummarySchema,
    type CourseInstallmentSummary,
} from './schemas/installment';
import {
    rawTheoryPracticeSignalSchema,
    type TheoryPracticeSignal,
} from './schemas/theory-practice';
import type { SchoolStudentsParams } from './types';

export const getSchoolStudents = async (
    schoolSlug: string,
    params: SchoolStudentsParams,
): Promise<SchoolStudentsResponse> => {
    return queryRequired(
        schoolsApiPaths.membershipStudents.format({ schoolSlug }),
        rawSchoolStudentsResponseSchema,
        { params: { ...params } },
    );
};

export const getSchoolStudentsWaitingInstructor = async (
    schoolSlug: string,
    params: Pick<SchoolStudentsParams, 'limit' | 'offset'>,
): Promise<SchoolWaitingInstructorStudentsResponse> => {
    return queryRequired(
        schoolsApiPaths.membershipStudentsWaitingInstructor.format({
            schoolSlug,
        }),
        rawSchoolWaitingInstructorStudentsResponseSchema,
        { params: { limit: params.limit, offset: params.offset } },
    );
};

// An instructor the school does not have is an ordinary answer from the API, so
// the page turns it into "not found" rather than crashing the render.
export const getSchoolPreferredInstructorQueue = async (
    schoolSlug: string,
    instructorUuid: string,
    params: Pick<SchoolStudentsParams, 'limit' | 'offset'>,
): Promise<SchoolPreferredInstructorQueueResponse | null> => {
    return query(
        schoolsApiPaths.membershipStudentsPreferredInstructorQueue.format({
            schoolSlug,
            instructorUuid,
        }),
        rawSchoolPreferredInstructorQueueResponseSchema,
        {
            params: { limit: params.limit, offset: params.offset },
            nullableStatuses: [403, 404],
        },
    );
};

export const getSchoolStudent = async (
    schoolSlug: string,
    courseUuid: string,
): Promise<SchoolStudentDetail | null> => {
    return query(
        schoolsApiPaths.membershipStudent.format({
            schoolSlug,
            courseUuid,
        }),
        rawSchoolStudentDetailSchema,
        { nullableStatuses: [403, 404] },
    );
};

export const getSchoolStudentReadiness = async (
    schoolSlug: string,
    courseUuid: string,
): Promise<CourseReadiness | null> => {
    return query(
        schoolsApiPaths.membershipStudentReadiness.format({
            schoolSlug,
            courseUuid,
        }),
        rawCourseReadinessSchema,
        { nullableStatuses: [403, 404] },
    );
};

export const updateSchoolStudentReadiness = async (
    schoolSlug: string,
    courseUuid: string,
    input: CourseReadinessUpdateInput,
): Promise<CourseReadiness | null> => {
    const response = await api.patch(
        schoolsApiPaths.membershipStudentReadiness.format({
            schoolSlug,
            courseUuid,
        }),
        {
            ...input,
            // The date-picker adapter sends '' when cleared; the backend's
            // DateField only accepts a real date or null.
            medicalCertificateValidUntil:
                input.medicalCertificateValidUntil || null,
        },
    );

    const result = await readMutation(response, {
        key: 'readiness',
        parse: (raw) => rawCourseReadinessSchema.parse(raw),
        fallbackMessage: '',
        failureCode: 'SCHOOL_STUDENT_READINESS_UPDATE_FAILED',
        refusalStatuses: [403, 404],
    });
    return result.readiness;
};

export const getSchoolStudentCourseClosure = async (
    schoolSlug: string,
    courseUuid: string,
): Promise<CourseClosureState | null> => {
    return query(
        schoolsApiPaths.membershipStudentCourseClosure.format({
            schoolSlug,
            courseUuid,
        }),
        rawCourseClosureStateSchema,
        { nullableStatuses: [403, 404] },
    );
};

export const closeSchoolStudentCourse = async (
    schoolSlug: string,
    courseUuid: string,
    input: { reason: string; note?: string },
): Promise<MutationResult<'closed'>> => {
    const response = await api.post(
        schoolsApiPaths.membershipStudentCourseClosure.format({
            schoolSlug,
            courseUuid,
        }),
        input,
    );

    return readMutation(response, {
        key: 'closed',
        fallbackMessage: 'Nie udało się zamknąć kursu.',
        failureCode: 'SCHOOL_STUDENT_COURSE_CLOSE_FAILED',
    });
};

export const getSchoolStudentTheoryPractice = async (
    schoolSlug: string,
    courseUuid: string,
): Promise<TheoryPracticeSignal | null> => {
    return query(
        schoolsApiPaths.membershipStudentTheoryPractice.format({
            schoolSlug,
            courseUuid,
        }),
        rawTheoryPracticeSignalSchema,
        { nullableStatuses: [403, 404] },
    );
};

export const getSchoolStudentCompletionPackage = async (
    schoolSlug: string,
    courseUuid: string,
): Promise<CompletionPackage | null> => {
    return query(
        schoolsApiPaths.membershipStudentCompletionPackage.format({
            schoolSlug,
            courseUuid,
        }),
        rawCompletionPackageSchema,
        { nullableStatuses: [403, 404] },
    );
};

export interface SchoolDocumentBulkExportParams {
    closedFrom?: string;
    closedTo?: string;
    readyOnly?: boolean;
    preview?: boolean;
}

/** A 400 here carries a message the office can act on and must not be swallowed into an empty state. */
export const getSchoolDocumentBulkExport = async (
    schoolSlug: string,
    {
        closedFrom,
        closedTo,
        readyOnly,
        preview,
    }: SchoolDocumentBulkExportParams,
): Promise<DocumentBulkExport | Forbidden | null> => {
    return queryOrForbidden(
        schoolsApiPaths.membershipDocumentBulkExport.format({ schoolSlug }),
        rawDocumentBulkExportSchema,
        {
            params: {
                closedFrom,
                closedTo,
                readyOnly: readyOnly ? 'true' : undefined,
                preview: preview ? 'true' : undefined,
            },
            nullableStatuses: [404],
        },
    );
};

/** The raw answer: a refusal carries the sentence the office reads, a 429 its wait. */
export const getSchoolDocumentBulkDownload = async (
    schoolSlug: string,
    { closedFrom, closedTo, readyOnly }: SchoolDocumentBulkExportParams,
): Promise<Response> =>
    api.get(
        schoolsApiPaths.membershipDocumentBulkDownload.format({ schoolSlug }),
        {
            closedFrom,
            closedTo,
            readyOnly: readyOnly ? 'true' : undefined,
        },
    );

export const getSchoolStudentInstallments = async (
    schoolSlug: string,
    courseUuid: string,
): Promise<CourseInstallmentSummary | null> => {
    return query(
        schoolsApiPaths.membershipStudentInstallments.format({
            schoolSlug,
            courseUuid,
        }),
        rawCourseInstallmentSummarySchema,
        { nullableStatuses: [403, 404] },
    );
};

export const addSchoolStudentInstallment = async (
    schoolSlug: string,
    courseUuid: string,
    input: { amount: number; dueOn: string; note?: string },
): Promise<MutationResult<'saved'>> => {
    const response = await api.post(
        schoolsApiPaths.membershipStudentInstallments.format({
            schoolSlug,
            courseUuid,
        }),
        input,
    );

    return readMutation(response, {
        key: 'saved',
        fallbackMessage: 'Nie udało się zapisać raty.',
        failureCode: 'SCHOOL_STUDENT_INSTALLMENT_ADD_FAILED',
    });
};

export const updateSchoolStudentInstallment = async (
    schoolSlug: string,
    courseUuid: string,
    installmentUuid: string,
    input: { amount: number; dueOn: string; note?: string },
): Promise<MutationResult<'saved'>> => {
    const response = await api.patch(
        schoolsApiPaths.membershipStudentInstallment.format({
            schoolSlug,
            courseUuid,
            installmentUuid,
        }),
        input,
    );

    return readMutation(response, {
        key: 'saved',
        fallbackMessage: 'Nie udało się poprawić raty.',
        failureCode: 'SCHOOL_STUDENT_INSTALLMENT_UPDATE_FAILED',
    });
};

export const deleteSchoolStudentInstallment = async (
    schoolSlug: string,
    courseUuid: string,
    installmentUuid: string,
): Promise<MutationResult<'deleted'>> => {
    const response = await api.del(
        schoolsApiPaths.membershipStudentInstallment.format({
            schoolSlug,
            courseUuid,
            installmentUuid,
        }),
    );

    return readMutation(response, {
        key: 'deleted',
        fallbackMessage: 'Nie udało się usunąć raty.',
        failureCode: 'SCHOOL_STUDENT_INSTALLMENT_DELETE_FAILED',
    });
};

export const markSchoolStudentInstallmentPaid = async (
    schoolSlug: string,
    courseUuid: string,
    installmentUuid: string,
): Promise<MutationResult<'paid'>> => {
    const response = await api.post(
        schoolsApiPaths.membershipStudentInstallmentPayment.format({
            schoolSlug,
            courseUuid,
            installmentUuid,
        }),
        {},
    );

    return readMutation(response, {
        key: 'paid',
        fallbackMessage: '',
        failureCode: 'SCHOOL_STUDENT_INSTALLMENT_MARK_PAID_FAILED',
    });
};

export const unmarkSchoolStudentInstallmentPaid = async (
    schoolSlug: string,
    courseUuid: string,
    installmentUuid: string,
): Promise<MutationResult<'unpaid'>> => {
    const response = await api.del(
        schoolsApiPaths.membershipStudentInstallmentPayment.format({
            schoolSlug,
            courseUuid,
            installmentUuid,
        }),
    );

    return readMutation(response, {
        key: 'unpaid',
        fallbackMessage: '',
        failureCode: 'SCHOOL_STUDENT_INSTALLMENT_UNMARK_PAID_FAILED',
    });
};

export const getSchoolStudentCompletionCertificate = async (
    schoolSlug: string,
    courseUuid: string,
): Promise<CompletionCertificateState | null> => {
    return query(
        schoolsApiPaths.membershipStudentCompletionCertificate.format({
            schoolSlug,
            courseUuid,
        }),
        rawCompletionCertificateStateSchema,
        { nullableStatuses: [403, 404] },
    );
};

/** The error body reaches the form: the manager has to know which statutory condition is unmet. */
export const issueSchoolStudentCompletionCertificate = async (
    schoolSlug: string,
    courseUuid: string,
): Promise<MutationResult<'issued'>> => {
    const response = await api.post(
        schoolsApiPaths.membershipStudentCompletionCertificate.format({
            schoolSlug,
            courseUuid,
        }),
        {},
    );

    const result = await readMutation(response, {
        key: 'issued',
        fallbackMessage:
            'Nie udało się wydać zaświadczenia o ukończeniu szkolenia.',
        failureCode: 'SCHOOL_STUDENT_CERTIFICATE_ISSUE_FAILED',
    });
    if (result.issued) return result;

    // The refusal payload is crafted: `detail` says the certificate cannot be
    // issued and `missing` names which statutory conditions are unmet, so both
    // halves are read here rather than through the generic message path.
    const body = result.errorBody as
        { detail?: unknown; missing?: unknown } | null | undefined;
    const detail = typeof body?.detail === 'string' ? body.detail : undefined;
    const missing = Array.isArray(body?.missing)
        ? (body.missing as string[]).join(', ')
        : undefined;
    const message = [detail, missing].filter(Boolean).join(' Brakuje: ');

    return message ? { ...result, errorMessage: message } : result;
};

export const getSchoolStudentInstructorOptions = async (
    schoolSlug: string,
    courseUuid: string,
): Promise<StudentInstructorOptionsResponse | null> => {
    return query(
        schoolsApiPaths.membershipStudentInstructor.format({
            schoolSlug,
            courseUuid,
        }),
        rawStudentInstructorOptionsResponseSchema,
        { nullableStatuses: [403, 404] },
    );
};

export const updateSchoolStudentInstructor = async (
    input: StudentInstructorAssignmentInput,
): Promise<SchoolStudentDetail | null> => {
    const response = await api.patch(
        schoolsApiPaths.membershipStudentInstructor.format({
            schoolSlug: input.schoolSlug,
            courseUuid: input.courseUuid,
        }),
        {
            instructorUuid: input.instructorUuid || null,
            note: input.note ?? '',
            overrideReason: input.overrideReason ?? '',
        },
    );

    const result = await readMutation(response, {
        key: 'student',
        parse: (raw) => rawSchoolStudentDetailSchema.parse(raw),
        fallbackMessage: '',
        failureCode: 'SCHOOL_STUDENT_INSTRUCTOR_UPDATE_FAILED',
        refusalStatuses: [403, 404],
    });
    return result.student;
};

export const createSchoolStudentInstructorProposal = async (
    input: StudentInstructorProposalInput,
): Promise<SchoolStudentDetail | null> => {
    const response = await api.post(
        schoolsApiPaths.membershipStudentInstructorProposals.format({
            schoolSlug: input.schoolSlug,
            courseUuid: input.courseUuid,
        }),
        {
            instructorUuid: input.instructorUuid,
            reason: input.reason,
            message: input.message ?? '',
        },
    );

    const result = await readMutation(response, {
        key: 'student',
        parse: (raw) => rawSchoolStudentDetailSchema.parse(raw),
        fallbackMessage: '',
        failureCode: 'SCHOOL_STUDENT_INSTRUCTOR_PROPOSAL_CREATE_FAILED',
        refusalStatuses: [403, 404],
    });
    return result.student;
};

export const cancelSchoolStudentInstructorProposal = async (
    input: StudentInstructorProposalCancelInput,
): Promise<SchoolStudentDetail | null> => {
    const response = await api.patch(
        schoolsApiPaths.membershipStudentInstructorProposalCancel.format({
            schoolSlug: input.schoolSlug,
            courseUuid: input.courseUuid,
            proposalUuid: input.proposalUuid,
        }),
        { note: input.note ?? '' },
    );

    const result = await readMutation(response, {
        key: 'student',
        parse: (raw) => rawSchoolStudentDetailSchema.parse(raw),
        fallbackMessage: '',
        failureCode: 'SCHOOL_STUDENT_INSTRUCTOR_PROPOSAL_CANCEL_FAILED',
        refusalStatuses: [403, 404],
    });
    return result.student;
};

export const createSchoolStudentEnrollment = async (
    input: StudentEnrollmentCreateInput,
): Promise<MutationResult<'enrolled'>> => {
    const response = await api.post(
        schoolsApiPaths.membershipStudentEnrollments.format({
            schoolSlug: input.schoolSlug,
        }),
        {
            email: input.email.trim(),
            firstName: input.firstName.trim(),
            lastName: input.lastName.trim(),
            phone: input.phone?.trim() ?? '',
            offerUuid: input.offerUuid,
            // The form hands over what was typed; whole zloty is what the
            // API takes, and this is the one place the two meet.
            totalPrice: Number(normalizeAmountInput(input.totalPrice)),
            ...(input.startedAt ? { startedAt: input.startedAt } : {}),
            ...(input.branchUuid ? { branchUuid: input.branchUuid } : {}),
        },
    );

    return readMutation(response, {
        key: 'enrolled',
        fallbackMessage: 'Nie udało się zapisać kursanta.',
        failureCode: 'SCHOOL_STUDENT_ENROLLMENT_FAILED',
    });
};

export const sendSchoolStudentInvitation = async (
    schoolSlug: string,
    courseUuid: string,
): Promise<MutationResult<'sent'>> => {
    const response = await api.post(
        schoolsApiPaths.membershipStudentInvitation.format({
            schoolSlug,
            courseUuid,
        }),
        {},
    );

    return readMutation(response, {
        key: 'sent',
        fallbackMessage: 'Nie udało się wysłać zaproszenia.',
        failureCode: 'SCHOOL_STUDENT_INVITATION_FAILED',
    });
};

export const grantSchoolStudentTheoryAccess = async (
    input: StudentTheoryAccessInput,
): Promise<MutationResult<'granted'>> => {
    const response = await api.post(
        schoolsApiPaths.membershipStudentTheoryAccess.format({
            schoolSlug: input.schoolSlug,
            courseUuid: input.courseUuid,
        }),
        {
            // The form collects a day; access runs to the end of it, not to
            // midnight at its start, or a grant "until the 30th" would expire
            // before the learner opens the app on the 30th.
            expiresAt: `${input.expiresAt}T23:59:59`,
            reason: input.reason,
        },
    );

    return readMutation(response, {
        key: 'granted',
        fallbackMessage: 'Nie udało się otworzyć dostępu.',
        failureCode: 'SCHOOL_STUDENT_THEORY_ACCESS_GRANT_FAILED',
    });
};

export const revokeSchoolStudentTheoryAccess = async (input: {
    schoolSlug: string;
    courseUuid: string;
}): Promise<MutationResult<'revokedCount', number>> => {
    const response = await api.del(
        schoolsApiPaths.membershipStudentTheoryAccess.format({
            schoolSlug: input.schoolSlug,
            courseUuid: input.courseUuid,
        }),
    );

    // The count decides which sentence the panel shows: taking nothing back is
    // a different answer from taking something back, and both are successes.
    return readMutation(response, {
        key: 'revokedCount',
        parse: (body) => {
            const count =
                typeof body === 'object' &&
                body !== null &&
                'revokedCount' in body
                    ? Number(body.revokedCount)
                    : 0;
            return Number.isFinite(count) ? count : 0;
        },
        fallbackMessage: 'Nie udało się cofnąć dostępu.',
        failureCode: 'SCHOOL_STUDENT_THEORY_ACCESS_REVOKE_FAILED',
    });
};
