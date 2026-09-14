'use client';

import { useEffect } from 'react';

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
    useEffect(() => {
        if (!open) return;

        form.reset(values);
    }, [form, open, values]);
};
