'use server';

import { revalidatePath } from 'next/cache';

import { updateSchoolStudentReadiness } from './api';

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
        pkkCompleted: getCheckboxValue(formData, 'pkkCompleted'),
        medicalCertificateCompleted: getCheckboxValue(
            formData,
            'medicalCertificateCompleted',
        ),
        guardianConsentCompleted: getCheckboxValue(
            formData,
            'guardianConsentCompleted',
        ),
        psychologicalCertificateCompleted: getCheckboxValue(
            formData,
            'psychologicalCertificateCompleted',
        ),
        theoryCompleted: getCheckboxValue(formData, 'theoryCompleted'),
        theoryPassedInWord: getCheckboxValue(formData, 'theoryPassedInWord'),
        firstAidCompleted: getCheckboxValue(formData, 'firstAidCompleted'),
        internalExamRequired: getCheckboxValue(
            formData,
            'internalExamRequired',
        ),
        internalTheoryExamPassed: getCheckboxValue(
            formData,
            'internalTheoryExamPassed',
        ),
        internalPracticalExamPassed: getCheckboxValue(
            formData,
            'internalPracticalExamPassed',
        ),
    };

    await updateSchoolStudentReadiness(schoolUuid, courseUuid, input);

    revalidatePath(`/szkoly/${schoolUuid}`);
    revalidatePath(`/szkoly/${schoolUuid}/kursanci`);
    revalidatePath(`/szkoly/${schoolUuid}/kursanci/${courseUuid}`);
};
