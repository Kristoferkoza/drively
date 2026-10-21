'use server';

import {
    createMutationAction,
    revalidatePaths,
    type ValidationResult,
} from '@/lib/actions';
import {
    courseReadinessWriteSchema,
    type CourseReadinessUpdateInput,
} from '@/lib/course-readiness/schemas';
import { createFieldGetter } from '@/lib/form';
import {
    getBooleanValue,
    getOptionalBooleanValue,
} from '@/lib/forms/form-data';
import { toValidationResult } from '@/lib/forms/to-validation-result';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/form-state';

import {
    closeSchoolStudentCourse,
    createSchoolStudentEnrollment,
    issueSchoolStudentCompletionCertificate,
    sendSchoolStudentInvitation,
    setSchoolStudentBirthDate,
    updateSchoolStudentReadiness,
} from '../api/students';
import {
    studentBirthDateFormSchema,
    studentEnrollmentCreateFormSchema,
    type StudentBirthDateInput,
    type StudentEnrollmentCreateInput,
} from '../schemas/enrollment';

const READINESS_UPDATE_ERROR_MESSAGE =
    'Nie udało się zapisać checklisty. Spróbuj ponownie za chwilę.';
// What the backend answers when another save landed after this form's read.
const READINESS_CONFLICT_STATUS = 409;

const getReadinessInput = (
    formData: FormData,
): ValidationResult<CourseReadinessUpdateInput> => {
    const getField = createFieldGetter(formData);
    const parsed = courseReadinessWriteSchema.safeParse({
        expectedUpdatedAt: getField('expectedUpdatedAt') ?? '',
        notes: getField('notes') ?? '',
        pkkDownloaded: getOptionalBooleanValue(formData, 'pkkDownloaded'),
        pkkReturned: getOptionalBooleanValue(formData, 'pkkReturned'),
        medicalCertificateValidUntil:
            getField('medicalCertificateValidUntil') ?? '',
        theoryCompleted: getBooleanValue(formData, 'theoryCompleted'),
        theoryPassedInWord: getBooleanValue(formData, 'theoryPassedInWord'),
        firstAidCompleted: getBooleanValue(formData, 'firstAidCompleted'),
        internalExamRequired: getBooleanValue(formData, 'internalExamRequired'),
        internalTheoryExamPassed: getBooleanValue(
            formData,
            'internalTheoryExamPassed',
        ),
        internalPracticalExamPassed: getBooleanValue(
            formData,
            'internalPracticalExamPassed',
        ),
    });

    return toValidationResult(parsed);
};

export const updateStudentReadiness = async (
    schoolSlug: string,
    courseUuid: string,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const paths = [
        schoolRoutes.dashboard.format({ schoolSlug }),
        schoolRoutes.students.format({ schoolSlug }),
        schoolRoutes.student.format({ schoolSlug, courseUuid }),
    ];
    const mutation = createMutationAction({
        parse: getReadinessInput,
        mutate: (input) =>
            updateSchoolStudentReadiness(schoolSlug, courseUuid, input),
        isSuccess: (result) => Boolean(result.readiness),
        revalidate: () => paths,
        failure: ({ result }) => {
            // The other save is stored, so the page has to read it again.
            if (result.status === READINESS_CONFLICT_STATUS) {
                revalidatePaths(paths);
            }
            return {
                success: false,
                message: result.errorMessage || READINESS_UPDATE_ERROR_MESSAGE,
            };
        },
        success: () => ({
            success: true,
            message: 'Checklista została zapisana.',
        }),
        invalidMessage: 'Nieprawidłowe dane checklisty.',
        errorMessage: READINESS_UPDATE_ERROR_MESSAGE,
        logLabel: 'updateStudentReadiness',
    });

    return mutation(_prev, formData);
};

/** The statutory gate lives in the backend; this passes the refusal through with its unmet conditions. */
export const issueStudentCompletionCertificate = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: (
            data: FormData,
        ): ValidationResult<{ schoolSlug: string; courseUuid: string }> => {
            const getField = createFieldGetter(data);
            const schoolSlug = getField('schoolSlug');
            const courseUuid = getField('courseUuid');
            if (!schoolSlug || !courseUuid) return { success: false };
            return { success: true, data: { schoolSlug, courseUuid } };
        },
        mutate: ({ schoolSlug, courseUuid }) =>
            issueSchoolStudentCompletionCertificate(schoolSlug, courseUuid),
        isSuccess: (result) => Boolean(result.issued),
        revalidate: ({ input }) => [schoolRoutes.student.format(input)],
        success: () => ({
            success: true,
            message: 'Zaświadczenie o ukończeniu szkolenia zostało wydane.',
        }),
        failure: ({ result }) => ({
            success: false,
            message:
                result.errorMessage ??
                'Nie udało się wydać zaświadczenia o ukończeniu szkolenia. Spróbuj ponownie za chwilę.',
        }),
        invalidMessage: 'Nieprawidłowe dane wydania zaświadczenia.',
        errorMessage:
            'Nie udało się wydać zaświadczenia o ukończeniu szkolenia. Spróbuj ponownie za chwilę.',
        logLabel: 'issueStudentCompletionCertificate',
    });

    return mutation(_prev, formData);
};

/** One-way: closing writes the register entry, so a course that resumes is new. */
export const closeStudentCourse = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: (
            data: FormData,
        ): ValidationResult<{
            schoolSlug: string;
            courseUuid: string;
            reason: string;
            note: string;
        }> => {
            const getField = createFieldGetter(data);
            const schoolSlug = getField('schoolSlug');
            const courseUuid = getField('courseUuid');
            const reason = getField('reason');
            if (!schoolSlug || !courseUuid || !reason) {
                return { success: false };
            }
            return {
                success: true,
                data: {
                    schoolSlug,
                    courseUuid,
                    reason,
                    note: getField('note') ?? '',
                },
            };
        },
        mutate: ({ schoolSlug, courseUuid, reason, note }) =>
            closeSchoolStudentCourse(schoolSlug, courseUuid, { reason, note }),
        isSuccess: (result) => Boolean(result.closed),
        revalidate: ({ input }) => [
            schoolRoutes.students.format({ schoolSlug: input.schoolSlug }),
            schoolRoutes.student.format({
                schoolSlug: input.schoolSlug,
                courseUuid: input.courseUuid,
            }),
        ],
        success: () => ({
            success: true,
            message: 'Kurs został zamknięty.',
        }),
        failure: ({ result }) => ({
            success: false,
            message:
                result.errorMessage ??
                'Nie udało się zamknąć kursu. Spróbuj ponownie za chwilę.',
        }),
        invalidMessage: 'Nieprawidłowe dane zamknięcia kursu.',
        errorMessage:
            'Nie udało się zamknąć kursu. Spróbuj ponownie za chwilę.',
        logLabel: 'closeStudentCourse',
    });

    return mutation(_prev, formData);
};

export const createStudentEnrollment = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: (
            data: FormData,
        ): ValidationResult<StudentEnrollmentCreateInput> => {
            const getField = createFieldGetter(data);
            const parsed = studentEnrollmentCreateFormSchema.safeParse({
                schoolSlug: getField('schoolSlug'),
                email: getField('email') ?? '',
                firstName: getField('firstName') ?? '',
                lastName: getField('lastName') ?? '',
                phone: getField('phone') ?? '',
                birthDate: getField('birthDate') ?? '',
                offerUuid: getField('offerUuid'),
                totalPrice: getField('totalPrice') ?? '',
                startedAt: getField('startedAt') ?? '',
                branchUuid: getField('branchUuid') ?? '',
            });
            return toValidationResult(parsed);
        },
        mutate: (input) => createSchoolStudentEnrollment(input),
        isSuccess: (result) => Boolean(result.enrolled),
        // The roster changed, so the list is refetched. This stops at creating
        // the enrolment: the schedule stays with the card that can already edit one.
        revalidate: ({ input }) => [
            schoolRoutes.students.format({ schoolSlug: input.schoolSlug }),
        ],
        success: () => ({
            success: true,
            message: 'Kursant został zapisany na kurs.',
            description: 'Otwórz jego kartę, żeby uzgodnić harmonogram wpłat.',
        }),
        failure: ({ result }) => ({
            success: false,
            message:
                result.errorMessage ??
                'Nie udało się zapisać kursanta. Spróbuj ponownie za chwilę.',
        }),
        invalidMessage:
            'Wskaż kursanta albo podaj dane nowej osoby, wybierz kurs i podaj cenę.',
        errorMessage:
            'Nie udało się zapisać kursanta. Spróbuj ponownie za chwilę.',
        logLabel: 'createStudentEnrollment',
    });

    return mutation(_prev, formData);
};

export const sendStudentInvitation = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: (
            data: FormData,
        ): ValidationResult<{ schoolSlug: string; courseUuid: string }> => {
            const getField = createFieldGetter(data);
            const schoolSlug = getField('schoolSlug');
            const courseUuid = getField('courseUuid');
            if (!schoolSlug || !courseUuid) return { success: false };
            return { success: true, data: { schoolSlug, courseUuid } };
        },
        mutate: ({ schoolSlug, courseUuid }) =>
            sendSchoolStudentInvitation(schoolSlug, courseUuid),
        isSuccess: (result) => Boolean(result.sent),
        // The card stops offering the invitation once the learner uses the
        // account, and that state is read on this page.
        revalidate: ({ input }) => [schoolRoutes.student.format(input)],
        success: ({ result }) => ({
            success: true,
            message: 'Zaproszenie zostało wysłane.',
            description: [
                'Kursant ustawi hasło z linku w wiadomości.',
                result.sent?.linkLifetime,
            ]
                .filter(Boolean)
                .join(' '),
        }),
        failure: ({ result }) => ({
            success: false,
            message:
                result.errorMessage ??
                'Nie udało się wysłać zaproszenia. Spróbuj ponownie za chwilę.',
        }),
        invalidMessage:
            'Nie udało się wysłać zaproszenia. Odśwież stronę i spróbuj ponownie.',
        errorMessage:
            'Nie udało się wysłać zaproszenia. Spróbuj ponownie za chwilę.',
        logLabel: 'sendStudentInvitation',
    });

    return mutation(_prev, formData);
};

/** Fills a missing date only; a date the account already has is refused by the backend. */
export const setStudentBirthDate = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: (data: FormData): ValidationResult<StudentBirthDateInput> => {
            const getField = createFieldGetter(data);
            const parsed = studentBirthDateFormSchema.safeParse({
                schoolSlug: getField('schoolSlug'),
                courseUuid: getField('courseUuid'),
                birthDate: getField('birthDate') ?? '',
            });
            return toValidationResult(parsed);
        },
        mutate: (input) => setSchoolStudentBirthDate(input),
        isSuccess: (result) => Boolean(result.saved),
        revalidate: ({ input }) => [schoolRoutes.student.format(input)],
        success: () => ({
            success: true,
            message: 'Data urodzenia została zapisana.',
        }),
        failure: ({ result }) => ({
            success: false,
            message:
                result.errorMessage ||
                'Nie udało się zapisać daty urodzenia. Spróbuj ponownie za chwilę.',
        }),
        invalidMessage: 'Podaj poprawną datę urodzenia.',
        errorMessage:
            'Nie udało się zapisać daty urodzenia. Spróbuj ponownie za chwilę.',
        logLabel: 'setStudentBirthDate',
    });

    return mutation(_prev, formData);
};
