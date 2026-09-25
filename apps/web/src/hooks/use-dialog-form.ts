'use client';

import type { DefaultValues, FieldValues } from 'react-hook-form';
import type { z } from 'zod';

import type { FormState } from '@/types/form-state';

import { useCloseDialogOnSuccess } from './use-close-dialog-on-success';
import { useDialogFormReset } from './use-dialog-form-reset';
import { useFormStateToast } from './use-form-state-toast';
import { useHookFormActionState } from './use-hook-form-action-state';

type FormSchema = z.ZodType<unknown, FieldValues>;

interface UseDialogFormOptions<S extends FormSchema, TState extends FormState> {
    action: (
        _prevState: Awaited<TState>,
        data: FormData,
    ) => TState | Promise<TState>;
    schema: S;
    defaultFormValues: DefaultValues<z.input<S>>;
    /** Omitted by a form that is always mounted open, such as one inside its own page. */
    open?: boolean;
    setOpen?: (open: boolean) => void;
    onSuccess?: () => void;
}

/** A form in a dialog: reset on open, a toast for the answer, and a close after success. */
export const useDialogForm = <
    S extends FormSchema,
    TState extends FormState = FormState,
>({
    action,
    schema,
    defaultFormValues,
    open,
    setOpen,
    onSuccess,
}: UseDialogFormOptions<S, TState>) => {
    const formState = useHookFormActionState({
        action,
        schema,
        defaultFormValues,
    });
    const closeOnSuccess = useCloseDialogOnSuccess({ setOpen, onSuccess });

    useDialogFormReset({
        form: formState.form,
        open,
        values: defaultFormValues,
    });
    useFormStateToast(formState.state, { onSuccess: closeOnSuccess });

    return { ...formState, open, setOpen };
};
