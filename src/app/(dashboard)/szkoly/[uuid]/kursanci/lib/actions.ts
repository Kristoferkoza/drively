'use server';

import { revalidatePath } from 'next/cache';

import { updateSchoolStudentReadiness } from './api';

const BOOLEAN_FIELDS = [
    'pkkCompleted',
    'medicalCertificateCompleted',
    'guardianConsentCompleted',
    'theoryCompleted',
    'theoryPassedInWord',
    'firstAidCompleted',
    'internalExamRequired',
    'internalTheoryExamPassed',
    'internalPracticalExamPassed',
] as const;

const getCheckboxValue = (formData: FormData, name: string): boolean =>
    formData.get(name) === 'on';

export const updateStudentReadiness = async (
    schoolUuid: string,
    courseUuid: string,
    formData: FormData,
): Promise<void> => {
    const input: Record<string, unknown> = {
        pkkNumber: String(formData.get('pkkNumber') ?? ''),
        notes: String(formData.get('notes') ?? ''),
    };

    BOOLEAN_FIELDS.forEach((field) => {
        input[field] = getCheckboxValue(formData, field);
    });

    await updateSchoolStudentReadiness(schoolUuid, courseUuid, input);

    revalidatePath(`/szkoly/${schoolUuid}`);
    revalidatePath(`/szkoly/${schoolUuid}/kursanci`);
    revalidatePath(`/szkoly/${schoolUuid}/kursanci/${courseUuid}`);
};
