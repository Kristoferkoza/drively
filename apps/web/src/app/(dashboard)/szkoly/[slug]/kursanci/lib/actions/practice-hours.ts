'use server';

import { createMutationAction, type ValidationResult } from '@/lib/actions';
import { createFieldGetter } from '@/lib/form';
import { toValidationResult } from '@/lib/forms/to-validation-result';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/form-state';

import { addSchoolStudentPracticeHours } from '../api/practice-hours';
import {
    practiceHoursFormSchema,
    toPracticeHoursPayload,
    type PracticeHoursInput,
} from '../schemas/practice-hours';

export const addStudentPracticeHours = async (
    prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: (data: FormData): ValidationResult<PracticeHoursInput> => {
            const getField = createFieldGetter(data);
            return toValidationResult(
                practiceHoursFormSchema.safeParse({
                    schoolSlug: getField('schoolSlug'),
                    courseUuid: getField('courseUuid'),
                    hours: getField('hours') ?? '',
                    reason: getField('reason') ?? '',
                    amount: getField('amount') ?? '',
                    dueOn: getField('dueOn') ?? '',
                }),
            );
        },
        mutate: (input) =>
            addSchoolStudentPracticeHours(
                input.schoolSlug,
                input.courseUuid,
                toPracticeHoursPayload(input),
            ),
        isSuccess: (result) => Boolean(result.saved),
        revalidate: ({ input }) => [schoolRoutes.student.format(input)],
        success: () => ({
            success: true,
            message: 'Godziny jazd zostały dodane.',
            description: 'Limit kursu wzrósł, a kursant widzi go u siebie.',
        }),
        failure: ({ result }) => ({
            success: false,
            message:
                result.errorMessage ??
                'Nie udało się dodać godzin jazd. Spróbuj ponownie za chwilę.',
        }),
        invalidMessage: 'Sprawdź liczbę godzin, powód i ratę.',
        errorMessage:
            'Nie udało się dodać godzin jazd. Spróbuj ponownie za chwilę.',
        logLabel: 'addStudentPracticeHours',
    });

    return mutation(prev, formData);
};
