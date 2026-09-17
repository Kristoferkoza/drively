'use server';

import {
    createMutationAction,
    runMutationAction,
    type ValidationResult,
} from '@/lib/actions';
import {
    courseReadinessUpdateSchema,
    type CourseReadinessUpdateInput,
} from '@/lib/course-readiness/schemas';
import { createFieldGetter } from '@/lib/form';
import { getBooleanValue } from '@/lib/forms/form-data';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/form-state';

import {
    addSchoolStudentInstallment,
    cancelSchoolStudentInstructorProposal,
    closeSchoolStudentCourse,
    createSchoolStudentEnrollment,
    createSchoolStudentInstructorProposal,
    deleteSchoolStudentInstallment,
    grantSchoolStudentTheoryAccess,
    issueSchoolStudentCompletionCertificate,
    markSchoolStudentInstallmentPaid,
    revokeSchoolStudentTheoryAccess,
    sendSchoolStudentInvitation,
    unmarkSchoolStudentInstallmentPaid,
    updateSchoolStudentInstallment,
    updateSchoolStudentInstructor,
    updateSchoolStudentReadiness,
} from './api';
import {
    studentInstructorAssignmentSchema,
    studentInstructorProposalCancelSchema,
    studentInstructorProposalSchema,
    type StudentInstructorAssignmentInput,
    type StudentInstructorProposalCancelInput,
    type StudentInstructorProposalInput,
} from './schemas';
import {
    studentEnrollmentCreateFormSchema,
    studentTheoryAccessFormSchema,
    type StudentEnrollmentCreateInput,
    type StudentTheoryAccessInput,
} from './schemas/enrollment';
import {
    courseInstallmentCreateSchema,
    courseInstallmentTargetSchema,
    courseInstallmentUpdateSchema,
    type CourseInstallmentCreateInput,
    type CourseInstallmentTargetInput,
    type CourseInstallmentUpdateInput,
} from './schemas/installment';

const READINESS_UPDATE_ERROR_MESSAGE = 'Nie udało się zapisać checklisty.';

const getReadinessInput = (
    formData: FormData,
): ValidationResult<CourseReadinessUpdateInput> => {
    const getField = createFieldGetter(formData);
    const parsed = courseReadinessUpdateSchema.safeParse({
        pkkNumber: getField('pkkNumber') ?? '',
        notes: getField('notes') ?? '',
        pkkCompleted: getBooleanValue(formData, 'pkkCompleted'),
        pkkDownloaded: getBooleanValue(formData, 'pkkDownloaded'),
        pkkReturned: getBooleanValue(formData, 'pkkReturned'),
        medicalCertificateCompleted: getBooleanValue(
            formData,
            'medicalCertificateCompleted',
        ),
        medicalCertificateValidUntil:
            getField('medicalCertificateValidUntil') ?? '',
        guardianConsentCompleted: getBooleanValue(
            formData,
            'guardianConsentCompleted',
        ),
        psychologicalCertificateCompleted: getBooleanValue(
            formData,
            'psychologicalCertificateCompleted',
        ),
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

    if (!parsed.success) return { success: false };

    return { success: true, data: parsed.data };
};

export const updateStudentReadiness = async (
    schoolSlug: string,
    courseUuid: string,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getReadinessInput,
        mutate: (input) =>
            updateSchoolStudentReadiness(schoolSlug, courseUuid, input),
        isSuccess: Boolean,
        revalidate: () => [
            schoolRoutes.dashboard.format({ schoolSlug }),
            schoolRoutes.students.format({ schoolSlug }),
            schoolRoutes.student.format({ schoolSlug, courseUuid }),
        ],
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

const getInstructorAssignmentInput = (
    formData: FormData,
): ValidationResult<StudentInstructorAssignmentInput> => {
    const getField = createFieldGetter(formData);
    const parsed = studentInstructorAssignmentSchema.safeParse({
        schoolSlug: getField('schoolSlug'),
        courseUuid: getField('courseUuid'),
        instructorUuid: getField('instructorUuid') ?? '',
        note: getField('note') ?? '',
        // Read here or the panel would collect a reason the backend never sees,
        // and the refusal would claim none was given.
        overrideReason: getField('overrideReason') ?? '',
    });

    if (!parsed.success) return { success: false };

    return { success: true, data: parsed.data };
};

export const updateStudentInstructor = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getInstructorAssignmentInput,
        mutate: updateSchoolStudentInstructor,
        isSuccess: Boolean,
        revalidate: ({ input }) => [
            schoolRoutes.dashboard.format({ schoolSlug: input.schoolSlug }),
            schoolRoutes.students.format({ schoolSlug: input.schoolSlug }),
            schoolRoutes.student.format({
                schoolSlug: input.schoolSlug,
                courseUuid: input.courseUuid,
            }),
            // The inbox row disappears once the student has an
            // instructor, so the inbox has to be revalidated with the card.
            schoolRoutes.operations.format({ schoolSlug: input.schoolSlug }),
            schoolRoutes.operationsTab.format({
                schoolSlug: input.schoolSlug,
                tab: 'skrzynka',
            }),
        ],
        success: () => ({
            success: true,
            message: 'Instruktor został zapisany na karcie kursanta.',
        }),
        invalidMessage: 'Nieprawidłowe dane przypisania instruktora.',
        errorMessage: 'Nie udało się zapisać instruktora.',
        logLabel: 'updateStudentInstructor',
    });

    return mutation(_prev, formData);
};

const getInstructorProposalInput = (
    formData: FormData,
): ValidationResult<StudentInstructorProposalInput> => {
    const getField = createFieldGetter(formData);
    const parsed = studentInstructorProposalSchema.safeParse({
        schoolSlug: getField('schoolSlug'),
        courseUuid: getField('courseUuid'),
        instructorUuid: getField('instructorUuid'),
        reason: getField('reason'),
        message: getField('message') ?? '',
    });

    if (!parsed.success) return { success: false };

    return { success: true, data: parsed.data };
};

export const createStudentInstructorProposal = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getInstructorProposalInput,
        mutate: createSchoolStudentInstructorProposal,
        isSuccess: Boolean,
        revalidate: ({ input }) => [
            schoolRoutes.dashboard.format({ schoolSlug: input.schoolSlug }),
            schoolRoutes.students.format({ schoolSlug: input.schoolSlug }),
            schoolRoutes.student.format({
                schoolSlug: input.schoolSlug,
                courseUuid: input.courseUuid,
            }),
        ],
        success: () => ({
            success: true,
            message: 'Propozycja instruktora została wysłana.',
        }),
        invalidMessage: 'Nieprawidłowe dane propozycji instruktora.',
        errorMessage: 'Nie udało się wysłać propozycji instruktora.',
        logLabel: 'createStudentInstructorProposal',
    });

    return mutation(_prev, formData);
};

const getInstructorProposalCancelInput = (
    formData: FormData,
): ValidationResult<StudentInstructorProposalCancelInput> => {
    const getField = createFieldGetter(formData);
    const parsed = studentInstructorProposalCancelSchema.safeParse({
        schoolSlug: getField('schoolSlug'),
        courseUuid: getField('courseUuid'),
        proposalUuid: getField('proposalUuid'),
        note: getField('note') ?? '',
    });

    if (!parsed.success) return { success: false };

    return { success: true, data: parsed.data };
};

export const cancelStudentInstructorProposal = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getInstructorProposalCancelInput,
        mutate: cancelSchoolStudentInstructorProposal,
        isSuccess: Boolean,
        revalidate: ({ input }) => [
            schoolRoutes.dashboard.format({ schoolSlug: input.schoolSlug }),
            schoolRoutes.students.format({ schoolSlug: input.schoolSlug }),
            schoolRoutes.student.format({
                schoolSlug: input.schoolSlug,
                courseUuid: input.courseUuid,
            }),
        ],
        success: () => ({
            success: true,
            message: 'Propozycja instruktora została anulowana.',
        }),
        invalidMessage: 'Nieprawidłowe dane anulowania propozycji.',
        errorMessage: 'Nie udało się anulować propozycji instruktora.',
        logLabel: 'cancelStudentInstructorProposal',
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
        isSuccess: (result) => result.ok,
        revalidate: ({ input }) => [
            schoolRoutes.student.format({
                schoolSlug: input.schoolSlug,
                courseUuid: input.courseUuid,
            }),
        ],
        success: () => ({
            success: true,
            message: 'Zaświadczenie o ukończeniu szkolenia zostało wydane.',
        }),
        failure: ({ result }) => ({
            success: false,
            message:
                result.message ??
                'Nie udało się wydać zaświadczenia o ukończeniu szkolenia.',
        }),
        invalidMessage: 'Nieprawidłowe dane wydania zaświadczenia.',
        errorMessage:
            'Nie udało się wydać zaświadczenia o ukończeniu szkolenia.',
        logLabel: 'issueStudentCompletionCertificate',
    });

    return mutation(_prev, formData);
};

/** The office records what was agreed; an overdue instalment warns but never refuses to teach. */
export const addStudentInstallment = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: (
            data: FormData,
        ): ValidationResult<CourseInstallmentCreateInput> => {
            const getField = createFieldGetter(data);
            const parsed = courseInstallmentCreateSchema.safeParse({
                schoolSlug: getField('schoolSlug'),
                courseUuid: getField('courseUuid'),
                amount: getField('amount') ?? '',
                dueOn: getField('dueOn'),
                note: getField('note') ?? '',
            });
            if (!parsed.success) return { success: false };
            return { success: true, data: parsed.data };
        },
        mutate: ({ schoolSlug, courseUuid, amount, dueOn, note }) =>
            addSchoolStudentInstallment(schoolSlug, courseUuid, {
                amount,
                dueOn,
                note,
            }),
        isSuccess: (result) => result.ok,
        revalidate: ({ input }) => [
            schoolRoutes.student.format({
                schoolSlug: input.schoolSlug,
                courseUuid: input.courseUuid,
            }),
        ],
        success: () => ({ success: true, message: 'Rata została zapisana.' }),
        failure: ({ result }) => ({
            success: false,
            message: result.message ?? 'Nie udało się zapisać raty.',
        }),
        invalidMessage: 'Podaj kwotę raty i termin płatności.',
        errorMessage: 'Nie udało się zapisać raty.',
        logLabel: 'addStudentInstallment',
    });

    return mutation(_prev, formData);
};

const getInstallmentTargetInput = (
    formData: FormData,
): ValidationResult<CourseInstallmentTargetInput> => {
    const getField = createFieldGetter(formData);
    const parsed = courseInstallmentTargetSchema.safeParse({
        schoolSlug: getField('schoolSlug'),
        courseUuid: getField('courseUuid'),
        installmentUuid: getField('installmentUuid'),
    });
    if (!parsed.success) return { success: false };
    return { success: true, data: parsed.data };
};

/** Record that an agreed instalment was actually paid. */
export const markStudentInstallmentPaid = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getInstallmentTargetInput,
        mutate: ({ schoolSlug, courseUuid, installmentUuid }) =>
            markSchoolStudentInstallmentPaid(
                schoolSlug,
                courseUuid,
                installmentUuid,
            ),
        isSuccess: Boolean,
        revalidate: ({ input }) => [
            schoolRoutes.student.format({
                schoolSlug: input.schoolSlug,
                courseUuid: input.courseUuid,
            }),
        ],
        success: () => ({
            success: true,
            message: 'Rata oznaczona jako opłacona.',
        }),
        invalidMessage: 'Nieprawidłowe dane raty.',
        errorMessage: 'Nie udało się oznaczyć raty jako opłaconej.',
        logLabel: 'markStudentInstallmentPaid',
    });

    return mutation(_prev, formData);
};

/** Nothing to validate beyond which instalment: the office may say a confirmation was wrong. */
export const unmarkStudentInstallmentPaid = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getInstallmentTargetInput,
        mutate: ({ schoolSlug, courseUuid, installmentUuid }) =>
            unmarkSchoolStudentInstallmentPaid(
                schoolSlug,
                courseUuid,
                installmentUuid,
            ),
        isSuccess: Boolean,
        revalidate: ({ input }) => [
            schoolRoutes.student.format({
                schoolSlug: input.schoolSlug,
                courseUuid: input.courseUuid,
            }),
        ],
        success: () => ({
            success: true,
            message: 'Wpłata została cofnięta.',
        }),
        invalidMessage: 'Nieprawidłowe dane raty.',
        errorMessage: 'Nie udało się cofnąć wpłaty.',
        logLabel: 'unmarkStudentInstallmentPaid',
    });

    return mutation(_prev, formData);
};

/** Refused by the backend once paid, and the message says so rather than the edit silently vanishing. */
export const updateStudentInstallment = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: (
            data: FormData,
        ): ValidationResult<CourseInstallmentUpdateInput> => {
            const getField = createFieldGetter(data);
            const parsed = courseInstallmentUpdateSchema.safeParse({
                schoolSlug: getField('schoolSlug'),
                courseUuid: getField('courseUuid'),
                installmentUuid: getField('installmentUuid'),
                amount: getField('amount') ?? '',
                dueOn: getField('dueOn'),
                note: getField('note') ?? '',
            });
            if (!parsed.success) return { success: false };
            return { success: true, data: parsed.data };
        },
        mutate: ({
            schoolSlug,
            courseUuid,
            installmentUuid,
            amount,
            dueOn,
            note,
        }) =>
            updateSchoolStudentInstallment(
                schoolSlug,
                courseUuid,
                installmentUuid,
                {
                    amount,
                    dueOn,
                    note,
                },
            ),
        isSuccess: (result) => result.ok,
        revalidate: ({ input }) => [
            schoolRoutes.student.format({
                schoolSlug: input.schoolSlug,
                courseUuid: input.courseUuid,
            }),
        ],
        success: () => ({ success: true, message: 'Rata została poprawiona.' }),
        failure: ({ result }) => ({
            success: false,
            message: result.message ?? 'Nie udało się poprawić raty.',
        }),
        invalidMessage: 'Podaj kwotę raty i termin płatności.',
        errorMessage: 'Nie udało się poprawić raty.',
        logLabel: 'updateStudentInstallment',
    });

    return mutation(_prev, formData);
};

/** Refused once the instalment is paid: the row is then a financial record, not a draft. */
export const deleteStudentInstallment = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getInstallmentTargetInput,
        mutate: ({ schoolSlug, courseUuid, installmentUuid }) =>
            deleteSchoolStudentInstallment(
                schoolSlug,
                courseUuid,
                installmentUuid,
            ),
        isSuccess: (result) => result.ok,
        revalidate: ({ input }) => [
            schoolRoutes.student.format({
                schoolSlug: input.schoolSlug,
                courseUuid: input.courseUuid,
            }),
        ],
        success: () => ({ success: true, message: 'Rata została usunięta.' }),
        failure: ({ result }) => ({
            success: false,
            message: result.message ?? 'Nie udało się usunąć raty.',
        }),
        invalidMessage: 'Nieprawidłowe dane raty.',
        errorMessage: 'Nie udało się usunąć raty.',
        logLabel: 'deleteStudentInstallment',
    });

    return mutation(_prev, formData);
};

/** One-way: closing starts the 14-day clock towards the starosta, so a course that resumes is new. */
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
        isSuccess: (result) => result.ok,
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
            message: result.message ?? 'Nie udało się zamknąć kursu.',
        }),
        invalidMessage: 'Nieprawidłowe dane zamknięcia kursu.',
        errorMessage: 'Nie udało się zamknąć kursu.',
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
                offerUuid: getField('offerUuid'),
                totalPrice: getField('totalPrice') ?? '',
                startedAt: getField('startedAt') ?? '',
                branchUuid: getField('branchUuid') ?? '',
            });
            if (!parsed.success) return { success: false };
            return { success: true, data: parsed.data };
        },
        mutate: (input) => createSchoolStudentEnrollment(input),
        isSuccess: (result) => result.ok,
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
            message: result.message ?? 'Nie udało się zapisać kursanta.',
        }),
        invalidMessage:
            'Wskaż kursanta albo podaj dane nowej osoby, wybierz kurs i podaj cenę.',
        errorMessage: 'Nie udało się zapisać kursanta.',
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
        isSuccess: (result) => result.ok,
        // The card stops offering the invitation once the learner uses the
        // account, and that state is read on this page.
        revalidate: ({ input }) => [
            schoolRoutes.student.format({
                schoolSlug: input.schoolSlug,
                courseUuid: input.courseUuid,
            }),
        ],
        success: () => ({
            success: true,
            message: 'Zaproszenie zostało wysłane.',
            description: 'Kursant ustawi hasło z linku w wiadomości.',
        }),
        failure: ({ result }) => ({
            success: false,
            message: result.message ?? 'Nie udało się wysłać zaproszenia.',
        }),
        invalidMessage: 'Nie udało się wysłać zaproszenia.',
        errorMessage: 'Nie udało się wysłać zaproszenia.',
        logLabel: 'sendStudentInvitation',
    });

    return mutation(_prev, formData);
};

export const grantStudentTheoryAccess = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: (data: FormData): ValidationResult<StudentTheoryAccessInput> => {
            const getField = createFieldGetter(data);
            const parsed = studentTheoryAccessFormSchema.safeParse({
                schoolSlug: getField('schoolSlug'),
                courseUuid: getField('courseUuid'),
                expiresAt: getField('expiresAt') ?? '',
                reason: getField('reason') ?? '',
            });
            if (!parsed.success) return { success: false };
            return { success: true, data: parsed.data };
        },
        mutate: (input) => grantSchoolStudentTheoryAccess(input),
        isSuccess: (result) => result.ok,
        revalidate: ({ input }) => [
            schoolRoutes.student.format({
                schoolSlug: input.schoolSlug,
                courseUuid: input.courseUuid,
            }),
        ],
        success: () => ({
            success: true,
            message: 'Dostęp do teorii został otwarty.',
            description: 'Kursant widzi go u siebie razem z datą końca.',
        }),
        failure: ({ result }) => ({
            success: false,
            message: result.message ?? 'Nie udało się otworzyć dostępu.',
        }),
        invalidMessage: 'Podaj datę końca i powód otwarcia dostępu.',
        errorMessage: 'Nie udało się otworzyć dostępu.',
        logLabel: 'grantStudentTheoryAccess',
    });

    return mutation(_prev, formData);
};

/**
 * Takes back only what this school opened. A learner may hold the same access
 * from a purchase or a promotion, and those are not the school's to touch, so
 * the count decides which sentence comes back: nothing to take back is a
 * success too, and saying otherwise would send the office looking for a fault.
 */
export const revokeStudentTheoryAccess = async (
    schoolSlug: string,
    courseUuid: string,
): Promise<FormState> =>
    runMutationAction({
        logLabel: 'revokeStudentTheoryAccess',
        mutate: () =>
            revokeSchoolStudentTheoryAccess({ schoolSlug, courseUuid }),
        isSuccess: (result) => result.ok,
        failure: (result) => ({
            success: false,
            message: result.message ?? 'Nie udało się cofnąć dostępu.',
        }),
        revalidate: () => [
            schoolRoutes.student.format({ schoolSlug, courseUuid }),
        ],
        success: (result) =>
            (result.revokedCount ?? 0) === 0
                ? {
                      success: true,
                      message:
                          'Ta szkoła nie ma otwartego dostępu dla tego kursanta.',
                      description: 'Nic nie zostało cofnięte.',
                  }
                : {
                      success: true,
                      message: 'Dostęp do teorii został cofnięty.',
                      description:
                          'Kursant przestaje mieć dostęp otwarty przez tę szkołę.',
                  },
    });
