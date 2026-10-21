'use server';

import { createMutationAction, type ValidationResult } from '@/lib/actions';
import { getStringArrayValue, getStringValue } from '@/lib/forms/form-data';
import { toValidationResult } from '@/lib/forms/to-validation-result';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/form-state';

import { updateSchoolStaffTeaching } from '../api';
import { staffTeachingFormSchema, type StaffTeachingInput } from '../schemas';

export const updateStaffTeaching = async (
    prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: (data: FormData): ValidationResult<StaffTeachingInput> =>
            toValidationResult(
                staffTeachingFormSchema.safeParse({
                    schoolSlug: getStringValue(data, 'schoolSlug'),
                    staffUuid: getStringValue(data, 'staffUuid'),
                    categories: getStringArrayValue(data, 'categories'),
                    instructorRecordNumber: getStringValue(
                        data,
                        'instructorRecordNumber',
                    ),
                    expectedUpdatedAt: getStringValue(
                        data,
                        'expectedUpdatedAt',
                    ),
                }),
            ),
        mutate: (input) => updateSchoolStaffTeaching(input),
        isSuccess: (result) => Boolean(result.saved),
        // Scheduling and assignment read the categories, so their pages refresh too.
        revalidate: ({ input }) => [
            schoolRoutes.staffMember.format(input),
            schoolRoutes.staff.format(input),
        ],
        success: () => ({
            success: true,
            message: 'Kategorie i numer ewidencyjny zostały zapisane.',
        }),
        failure: ({ result }) => ({
            success: false,
            message:
                result.errorMessage ??
                'Nie udało się zapisać kategorii i numeru ewidencyjnego. Spróbuj ponownie za chwilę.',
        }),
        invalidMessage: 'Sprawdź kategorie i numer ewidencyjny.',
        errorMessage:
            'Nie udało się zapisać kategorii i numeru ewidencyjnego. Spróbuj ponownie za chwilę.',
        logLabel: 'updateStaffTeaching',
    });

    return mutation(prev, formData);
};
