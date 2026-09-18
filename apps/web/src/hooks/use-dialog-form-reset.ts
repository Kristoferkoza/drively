'use client';

import { useEffect, useRef } from 'react';

import type { FieldValues, UseFormReturn } from 'react-hook-form';

interface UseDialogFormResetOptions<TValues extends FieldValues> {
    form: Pick<UseFormReturn<TValues>, 'reset'>;
    open?: boolean;
    values: Parameters<UseFormReturn<TValues>['reset']>[0];
}

export const useDialogFormReset = <TValues extends FieldValues>({
    form,
    open = true,
    values,
}: UseDialogFormResetOptions<TValues>) => {
    // Read through a ref, never a dependency: a caller that builds its defaults in
    // the component body hands over a new object on every render, and an effect
    // depending on that identity resets the form under the user's fingers.
    const valuesRef = useRef(values);

    // Declared first so it runs first in the same commit, which is what lets the
    // reset below read the values of the render that opened the dialog.
    useEffect(() => {
        valuesRef.current = values;
    });

    useEffect(() => {
        if (!open) return;

        form.reset(valuesRef.current);
    }, [form, open]);
};
