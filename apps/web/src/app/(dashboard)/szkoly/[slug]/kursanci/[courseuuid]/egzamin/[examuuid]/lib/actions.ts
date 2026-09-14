'use server';

import { runMutationAction } from '@/lib/actions';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/form-state';

import { signSchoolInternalExamSheet } from './api';

interface SignInternalExamSheetInput {
    schoolSlug: string;
    courseUuid: string;
    examUuid: string;
}

const examSheetSigned = <TData>(result: { success: boolean; data?: TData }) =>
    result.success && Boolean(result.data);

const getExamSheetPaths = (input: SignInternalExamSheetInput) => [
    schoolRoutes.studentExamSheet.format({
        schoolSlug: input.schoolSlug,
        courseUuid: input.courseUuid,
        examUuid: input.examUuid,
    }),
];

const getSignatureErrorMessage = (
    result: { error?: { message: string } },
    fallback: string,
): string => result.error?.message ?? fallback;

export const signInternalExamSheetAsExaminer = async (
    input: SignInternalExamSheetInput,
): Promise<FormState> =>
    runMutationAction({
        mutate: () =>
            signSchoolInternalExamSheet(
                input.schoolSlug,
                input.courseUuid,
                input.examUuid,
                'examiner',
            ),
        isSuccess: examSheetSigned,
        revalidate: () => getExamSheetPaths(input),
        success: () => ({
            success: true,
            message: 'Arkusz został podpisany przez egzaminatora.',
        }),
        failure: (result) => ({
            success: false,
            message: getSignatureErrorMessage(
                result,
                'Nie udało się podpisać arkusza jako egzaminator.',
            ),
        }),
        errorMessage: 'Nie udało się podpisać arkusza jako egzaminator.',
        logLabel: 'signInternalExamSheetAsExaminer',
    });

export const confirmInternalExamSheetStudentSignature = async (
    input: SignInternalExamSheetInput,
): Promise<FormState> =>
    runMutationAction({
        mutate: () =>
            signSchoolInternalExamSheet(
                input.schoolSlug,
                input.courseUuid,
                input.examUuid,
                'student',
            ),
        isSuccess: examSheetSigned,
        revalidate: () => getExamSheetPaths(input),
        success: () => ({
            success: true,
            message: 'Podpis kursanta został potwierdzony.',
        }),
        failure: (result) => ({
            success: false,
            message: getSignatureErrorMessage(
                result,
                'Nie udało się potwierdzić podpisu kursanta.',
            ),
        }),
        errorMessage: 'Nie udało się potwierdzić podpisu kursanta.',
        logLabel: 'confirmInternalExamSheetStudentSignature',
    });
