'use server';

import { createMutationAction, type ValidationResult } from '@/lib/actions';
import { createFieldGetter } from '@/lib/form';
import { toValidationResult } from '@/lib/forms/to-validation-result';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/form-state';

import {
    cancelSchoolStudentInstructorProposal,
    createSchoolStudentInstructorProposal,
    updateSchoolStudentInstructor,
} from '../api/instructor';
import {
    studentInstructorAssignmentSchema,
    studentInstructorProposalCancelSchema,
    studentInstructorProposalSchema,
    type StudentInstructorAssignmentInput,
    type StudentInstructorProposalCancelInput,
    type StudentInstructorProposalInput,
} from '../schemas';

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

    return toValidationResult(parsed);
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
        errorMessage:
            'Nie udało się zapisać instruktora. Spróbuj ponownie za chwilę.',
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

    return toValidationResult(parsed);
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
        errorMessage:
            'Nie udało się wysłać propozycji instruktora. Spróbuj ponownie za chwilę.',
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

    return toValidationResult(parsed);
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
        errorMessage:
            'Nie udało się anulować propozycji instruktora. Spróbuj ponownie za chwilę.',
        logLabel: 'cancelStudentInstructorProposal',
    });

    return mutation(_prev, formData);
};
