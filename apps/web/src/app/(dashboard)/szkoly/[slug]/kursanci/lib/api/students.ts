import 'server-only';

import { linkSentSchema, type LinkSent } from '@/lib/auth/link-sent';
import {
    rawCourseReadinessSchema,
    type CourseReadiness,
    type CourseReadinessUpdateInput,
} from '@/lib/course-readiness/schemas';
import { parseAmountInput } from '@/lib/whole-zloty';
import { api, query, queryRequired } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import { readMutation, type MutationResult } from '@/server/read-mutation';

import {
    rawSchoolPreferredInstructorQueueResponseSchema,
    rawSchoolStudentDetailSchema,
    rawSchoolStudentsResponseSchema,
    rawSchoolWaitingInstructorStudentsResponseSchema,
    type SchoolPreferredInstructorQueueResponse,
    type SchoolStudentDetail,
    type SchoolStudentsResponse,
    type SchoolWaitingInstructorStudentsResponse,
} from '../schemas';
import {
    rawCompletionCertificateStateSchema,
    type CompletionCertificateState,
} from '../schemas/completion-certificate';
import {
    rawCompletionPackageSchema,
    type CompletionPackage,
} from '../schemas/completion-package';
import {
    rawCourseClosureStateSchema,
    type CourseClosureState,
} from '../schemas/course-closure';
import type {
    StudentBirthDateInput,
    StudentEnrollmentCreateInput,
} from '../schemas/enrollment';
import {
    rawTheoryPracticeSignalSchema,
    type TheoryPracticeSignal,
} from '../schemas/theory-practice';
import type { SchoolStudentsParams } from '../types';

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

export const setSchoolStudentBirthDate = async (
    input: StudentBirthDateInput,
): Promise<MutationResult<'saved'>> => {
    const response = await api.patch(
        schoolsApiPaths.membershipStudent.format({
            schoolSlug: input.schoolSlug,
            courseUuid: input.courseUuid,
        }),
        { birthDate: input.birthDate },
    );

    return readMutation(response, {
        key: 'saved',
        fallbackMessage: 'Nie udało się zapisać daty urodzenia.',
        failureCode: 'SCHOOL_STUDENT_BIRTH_DATE_FAILED',
    });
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
): Promise<MutationResult<'readiness', CourseReadiness>> => {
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
            // Null is a checklist read before its row existed, not "skip the check".
            expectedUpdatedAt: input.expectedUpdatedAt || null,
        },
    );

    return readMutation(response, {
        key: 'readiness',
        parse: (raw) => rawCourseReadinessSchema.parse(raw),
        fallbackMessage: '',
        failureCode: 'SCHOOL_STUDENT_READINESS_UPDATE_FAILED',
        // A stale save answers 409, which the action reads to revalidate.
        refusalStatuses: [400, 403, 404, 409],
    });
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
            ...(input.birthDate ? { birthDate: input.birthDate } : {}),
            offerUuid: input.offerUuid,
            // The form hands over what was typed; whole zloty is what the
            // API takes, and this is the one place the two meet.
            totalPrice: parseAmountInput(input.totalPrice),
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
): Promise<MutationResult<'sent', LinkSent>> => {
    const response = await api.post(
        schoolsApiPaths.membershipStudentInvitation.format({
            schoolSlug,
            courseUuid,
        }),
        {},
    );

    return readMutation(response, {
        key: 'sent',
        parse: (raw) => linkSentSchema.parse(raw),
        fallbackMessage: 'Nie udało się wysłać zaproszenia.',
        failureCode: 'SCHOOL_STUDENT_INVITATION_FAILED',
    });
};
