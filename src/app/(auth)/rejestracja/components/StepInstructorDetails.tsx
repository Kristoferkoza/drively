import { useCallback, useState } from 'react';

import { useFormContext } from 'react-hook-form';

import type { RegisterFormValues } from '../lib/schemas';
import { CategoryPicker } from './CategoryPicker';
import { SchoolCodesPicker } from './SchoolCodesPicker';
import { StepHeader } from './StepHeader';

// Mock walidacji kodu szkoły (docelowo API)
const mockValidateSchool = async (code: string) => {
    await new Promise((r) => setTimeout(r, 500));
    const ok = Math.random() > 0.2;
    if (!ok) return null;
    return {
        code,
        name: `Auto Szkoła ${code.slice(0, 4).toUpperCase()}`,
        status: 'valid' as const,
    };
};

export const StepInstructorDetails = () => {
    const { watch, setValue, setError, clearErrors, formState } =
        useFormContext<RegisterFormValues>();

    const categories = watch('categories');
    const schoolCodes = watch('schoolCodes');

    const [schoolCodeLoading, setSchoolCodeLoading] = useState(false);

    const categoriesError = formState.errors.categories?.message as
        | string
        | undefined;
    const schoolsError = formState.errors.schoolCodes?.message as
        | string
        | undefined;

    const toggleCategory = useCallback(
        (val: string) => {
            const next = categories.includes(val)
                ? categories.filter((c) => c !== val)
                : [...categories, val];

            setValue('categories', next, { shouldValidate: true });
        },
        [categories, setValue],
    );

    const addSchoolCode = useCallback(
        async (raw: string) => {
            const code = raw.trim().toUpperCase();

            if (code.length !== 10) {
                setError('schoolCodes', {
                    type: 'manual',
                    message: 'Kod szkoły musi mieć dokładnie 10 znaków',
                });
                return;
            }

            if (schoolCodes.some((s) => s.code === code)) {
                setError('schoolCodes', {
                    type: 'manual',
                    message: 'Ta szkoła została już dodana',
                });
                return;
            }

            setSchoolCodeLoading(true);
            clearErrors('schoolCodes');

            const school = await mockValidateSchool(code);

            setSchoolCodeLoading(false);

            if (!school) {
                setError('schoolCodes', {
                    type: 'manual',
                    message: 'Nie znaleziono szkoły o podanym kodzie',
                });
                return;
            }

            setValue('schoolCodes', [...schoolCodes, school], {
                shouldValidate: true,
            });
        },
        [schoolCodes, setValue, setError, clearErrors],
    );

    const removeSchoolCode = useCallback(
        (code: string) => {
            setValue(
                'schoolCodes',
                schoolCodes.filter((s) => s.code !== code),
                { shouldValidate: true },
            );
        },
        [schoolCodes, setValue],
    );

    return (
        <div className="space-y-6">
            <StepHeader
                title="Szczegóły instruktora"
                description="Podaj swoje kwalifikacje i szkoły"
            />

            <CategoryPicker
                value={categories}
                error={categoriesError}
                onToggle={toggleCategory}
            />

            <SchoolCodesPicker
                value={schoolCodes}
                error={schoolsError}
                onAdd={async (code) => {
                    clearErrors('schoolCodes');
                    await addSchoolCode(code);
                }}
                onRemove={removeSchoolCode}
                pending={schoolCodeLoading}
            />
        </div>
    );
};
