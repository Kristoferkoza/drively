'use server';

import { revalidatePath } from 'next/cache';

import { courseReadinessUpdateSchema } from '@/lib/course-readiness/schemas';
import { createFieldGetter } from '@/lib/form';
import type { FormState } from '@/types/formState';

import { updateSchoolStudentReadiness } from './api';

const READINESS_UPDATE_ERROR_MESSAGE = 'Nie udało się zapisać checklisty.';

const getBooleanValue = (formData: FormData, name: string): boolean =>
    formData.get(name) === 'true';

export const updateStudentReadiness = async (
    schoolUuid: string,
    courseUuid: string,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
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

    if (!parsed.success) {
        return {
            success: false,
            message: 'Nieprawidłowe dane checklisty.',
        };
    }

    const result = await updateSchoolStudentReadiness(
        schoolUuid,
        courseUuid,
        parsed.data,
    );

    if (!result) {
        return { success: false, message: READINESS_UPDATE_ERROR_MESSAGE };
    }

    revalidatePath(`/szkoly/${schoolUuid}`);
    revalidatePath(`/szkoly/${schoolUuid}/kursanci`);
    revalidatePath(`/szkoly/${schoolUuid}/kursanci/${courseUuid}`);

    return { success: true, message: 'Checklista została zapisana.' };
};
