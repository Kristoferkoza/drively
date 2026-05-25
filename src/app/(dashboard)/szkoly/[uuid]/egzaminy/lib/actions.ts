'use server';

import { revalidatePath } from 'next/cache';

import { courseExamWriteSchema } from '@/lib/course-exams/schemas';
import type { FormState } from '@/types/formState';

import {
    createSchoolCourseExamService,
    updateSchoolCourseExamService,
} from './service';

const INVALID_DATA_MESSAGE = 'Nieprawidłowe dane egzaminu.';
const UNEXPECTED_ERROR_MESSAGE = 'Nie udało się zapisać egzaminu.';

const parseOptionalNumber = (value: FormDataEntryValue | null): number | null => {
    const text = String(value ?? '').trim();
    if (!text) return null;
    const numberValue = Number(text);
    return Number.isFinite(numberValue) ? numberValue : null;
};

const parseOptionalBoolean = (value: FormDataEntryValue | null): boolean | null => {
    const text = String(value ?? '').trim();
    if (!text) return null;
    if (text === 'true') return true;
    if (text === 'false') return false;
    return null;
};

const getExamInput = (formData: FormData) =>
    courseExamWriteSchema.safeParse({
        schoolUuid: formData.get('schoolUuid'),
        examUuid: formData.get('examUuid') || undefined,
        enrollmentUuid: formData.get('enrollmentUuid') || undefined,
        examKind: formData.get('examKind'),
        examType: formData.get('examType'),
        status: formData.get('status'),
        scheduledAt: String(formData.get('scheduledAt') ?? ''),
        theoryPoints: parseOptionalNumber(formData.get('theoryPoints')),
        practicePassed: parseOptionalBoolean(formData.get('practicePassed')),
        resultNote: String(formData.get('resultNote') ?? ''),
    });

export const createSchoolCourseExam = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const validatedFields = getExamInput(formData);
    if (!validatedFields.success || !validatedFields.data.schoolUuid) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    const result = await createSchoolCourseExamService(
        validatedFields.data as typeof validatedFields.data & { schoolUuid: string },
    );
    if (!result) {
        return { success: false, message: UNEXPECTED_ERROR_MESSAGE };
    }

    revalidatePath(`/szkoly/${validatedFields.data.schoolUuid}`);
    revalidatePath(`/szkoly/${validatedFields.data.schoolUuid}/egzaminy`);
    revalidatePath(
        `/szkoly/${validatedFields.data.schoolUuid}/kursanci/${result.enrollmentUuid}`,
    );

    return { success: true, message: 'Egzamin został dodany.' };
};

export const updateSchoolCourseExam = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const validatedFields = getExamInput(formData);
    if (
        !validatedFields.success ||
        !validatedFields.data.schoolUuid ||
        !validatedFields.data.examUuid
    ) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    const result = await updateSchoolCourseExamService(
        validatedFields.data as typeof validatedFields.data & {
            schoolUuid: string;
            examUuid: string;
        },
    );
    if (!result) {
        return { success: false, message: UNEXPECTED_ERROR_MESSAGE };
    }

    revalidatePath(`/szkoly/${validatedFields.data.schoolUuid}`);
    revalidatePath(`/szkoly/${validatedFields.data.schoolUuid}/egzaminy`);
    revalidatePath(
        `/szkoly/${validatedFields.data.schoolUuid}/kursanci/${result.enrollmentUuid}`,
    );

    return { success: true, message: 'Egzamin został zaktualizowany.' };
};
