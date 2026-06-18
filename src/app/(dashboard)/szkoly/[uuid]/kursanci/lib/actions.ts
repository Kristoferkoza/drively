'use server';

import { createMutationAction, type ValidationResult } from '@/lib/actions';
import {
    courseReadinessUpdateSchema,
    type CourseReadinessUpdateInput,
} from '@/lib/course-readiness/schemas';
import { createFieldGetter } from '@/lib/form';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/formState';

import {
    updateSchoolStudentInstructor,
    updateSchoolStudentReadiness,
} from './api';
import {
    studentInstructorAssignmentSchema,
    type StudentInstructorAssignmentInput,
} from './schemas';

const READINESS_UPDATE_ERROR_MESSAGE = 'Nie udało się zapisać checklisty.';

const getBooleanValue = (formData: FormData, name: string): boolean =>
    formData.get(name) === 'true';

const getReadinessInput = (
    formData: FormData,
): ValidationResult<CourseReadinessUpdateInput> => {
    const getField = createFieldGetter(formData);
    const parsed = courseReadinessUpdateSchema.safeParse({
        pkkNumber: getField('pkkNumber') ?? '',
        notes: getField('notes') ?? '',
        pkkCompleted: getBooleanValue(formData, 'pkkCompleted'),
        medicalCertificateCompleted: getBooleanValue(
            formData,
            'medicalCertificateCompleted',
        ),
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
    schoolUuid: string,
    courseUuid: string,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getReadinessInput,
        mutate: (input) =>
            updateSchoolStudentReadiness(schoolUuid, courseUuid, input),
        isSuccess: Boolean,
        revalidate: () => [
            schoolRoutes.dashboard.format({ schoolUuid }),
            schoolRoutes.students.format({ schoolUuid }),
            schoolRoutes.student.format({ schoolUuid, courseUuid }),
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
        schoolUuid: getField('schoolUuid'),
        courseUuid: getField('courseUuid'),
        instructorUuid: getField('instructorUuid') ?? '',
        note: getField('note') ?? '',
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
            schoolRoutes.dashboard.format({ schoolUuid: input.schoolUuid }),
            schoolRoutes.students.format({ schoolUuid: input.schoolUuid }),
            schoolRoutes.student.format({
                schoolUuid: input.schoolUuid,
                courseUuid: input.courseUuid,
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
