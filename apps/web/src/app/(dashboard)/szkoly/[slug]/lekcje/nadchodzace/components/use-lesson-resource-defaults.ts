'use client';

import { useEffect } from 'react';

type ResourceField = 'instructorUuid' | 'vehicleUuid';

interface ResourceForm {
    setValue(
        name: 'category' | ResourceField,
        value: string,
        options?: { shouldValidate?: boolean },
    ): void;
    getValues(name: ResourceField): unknown;
}

interface UseLessonResourceDefaultsOptions {
    form: ResourceForm;
    category: string;
    instructorOptions: readonly { uuid: string }[];
    vehicleOptions: readonly { uuid: string }[];
    /** Editing a lesson or a locked instructor keeps the chosen instructor even off the list. */
    keepInstructor?: boolean;
}

/** Clears an instructor or vehicle the current source cannot book; the office picks the next one. */
export const useLessonResourceDefaults = ({
    form,
    category,
    instructorOptions,
    vehicleOptions,
    keepInstructor = false,
}: UseLessonResourceDefaultsOptions) => {
    useEffect(() => {
        form.setValue('category', category);

        const clearIfUnavailable = (
            field: ResourceField,
            options: readonly { uuid: string }[],
        ) => {
            const current = form.getValues(field);
            if (!current || options.some((option) => option.uuid === current))
                return;
            form.setValue(field, '');
        };

        if (!keepInstructor)
            clearIfUnavailable('instructorUuid', instructorOptions);
        clearIfUnavailable('vehicleUuid', vehicleOptions);
    }, [category, form, instructorOptions, keepInstructor, vehicleOptions]);
};
