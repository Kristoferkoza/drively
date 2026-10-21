'use server';

import {
    createMutationAction,
    runMutationAction,
    type ValidationResult,
} from '@/lib/actions';
import { createFieldGetter } from '@/lib/form';
import { toValidationResult } from '@/lib/forms/to-validation-result';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/form-state';

import {
    grantSchoolStudentTheoryAccess,
    revokeSchoolStudentTheoryAccess,
} from '../api/theory-access';
import {
    studentTheoryAccessFormSchema,
    type StudentTheoryAccessInput,
} from '../schemas/enrollment';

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
            return toValidationResult(parsed);
        },
        mutate: (input) => grantSchoolStudentTheoryAccess(input),
        isSuccess: (result) => Boolean(result.granted),
        revalidate: ({ input }) => [schoolRoutes.student.format(input)],
        success: () => ({
            success: true,
            message: 'Dostęp do teorii został otwarty.',
            description: 'Kursant widzi go u siebie razem z datą końca.',
        }),
        failure: ({ result }) => ({
            success: false,
            message:
                result.errorMessage ??
                'Nie udało się otworzyć dostępu. Spróbuj ponownie za chwilę.',
        }),
        invalidMessage: 'Podaj datę końca i powód otwarcia dostępu.',
        errorMessage:
            'Nie udało się otworzyć dostępu. Spróbuj ponownie za chwilę.',
        logLabel: 'grantStudentTheoryAccess',
    });

    return mutation(_prev, formData);
};

/**
 * Takes back only what this school opened; access from a purchase or a promotion stays.
 * Nothing to take back is a success too, so the office does not go looking for a fault.
 */
export const revokeStudentTheoryAccess = async (
    schoolSlug: string,
    courseUuid: string,
): Promise<FormState> =>
    runMutationAction({
        logLabel: 'revokeStudentTheoryAccess',
        mutate: () =>
            revokeSchoolStudentTheoryAccess({ schoolSlug, courseUuid }),
        isSuccess: (result) => result.revokedCount !== null,
        failure: (result) => ({
            success: false,
            message:
                result.errorMessage ??
                'Nie udało się cofnąć dostępu. Spróbuj ponownie za chwilę.',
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
