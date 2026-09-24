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

/** Keeps category, instructor and vehicle on something the current source can actually book. */
export const useLessonResourceDefaults = ({
    form,
    category,
    instructorOptions,
    vehicleOptions,
    keepInstructor = false,
}: UseLessonResourceDefaultsOptions) => {
    useEffect(() => {
        form.setValue('category', category);

        const pickFirstIfMissing = (
            field: ResourceField,
            options: readonly { uuid: string }[],
        ) => {
            const current = form.getValues(field);
            if (options.some((option) => option.uuid === current)) return;
            form.setValue(field, options[0]?.uuid ?? '', {
                shouldValidate: true,
            });
        };

        if (!keepInstructor)
            pickFirstIfMissing('instructorUuid', instructorOptions);
        pickFirstIfMissing('vehicleUuid', vehicleOptions);
    }, [category, form, instructorOptions, keepInstructor, vehicleOptions]);
};
