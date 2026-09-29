/* Based on https://ryanknight.io/posts/using-useactionstate-with-react-hook-form */

import {
    startTransition,
    useActionState,
    useRef,
    type BaseSyntheticEvent,
} from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type DefaultValues, type FieldValues } from 'react-hook-form';
import type { z } from 'zod';

import type { FormState } from '@/types/form-state';

const initialState: FormState = {
    success: false,
};

type FormSchema = z.ZodType<unknown, FieldValues>;
type FormDataValue = Blob | boolean | number | string | null | undefined;

const appendFormDataValue = (
    formData: FormData,
    name: string,
    value: FormDataValue,
) => {
    if (value === null || value === undefined) return;

    if (value instanceof Blob) {
        formData.append(name, value);
        return;
    }

    formData.append(name, String(value));
};

const mergeValidatedValuesIntoFormData = (
    form: HTMLFormElement,
    values: FieldValues,
): FormData => {
    const formData = new FormData(form);

    Object.entries(values).forEach(([name, value]) => {
        if (Array.isArray(value)) {
            formData.delete(name);
            value.forEach((item: unknown) => {
                if (
                    item instanceof Blob ||
                    typeof item === 'boolean' ||
                    typeof item === 'number' ||
                    typeof item === 'string'
                ) {
                    appendFormDataValue(formData, name, item);
                }
            });
            return;
        }

        if (
            value instanceof Blob ||
            ['boolean', 'number', 'string'].includes(typeof value) ||
            value == null
        ) {
            formData.delete(name);
            appendFormDataValue(formData, name, value as FormDataValue);
        }
    });

    return formData;
};

interface Props<S extends FormSchema, TState extends FormState> {
    action: (
        _prevState: Awaited<TState>,
        data: FormData,
    ) => TState | Promise<TState>;
    schema: S;
    defaultFormValues: DefaultValues<z.input<S>>;
}

export const useHookFormActionState = <
    S extends FormSchema,
    TState extends FormState = FormState,
>({
    action,
    schema,
    defaultFormValues,
}: Props<S, TState>) => {
    const formRef = useRef<HTMLFormElement>(null);
    const [state, formAction, pending] = useActionState<TState, FormData>(
        action,
        initialState as Awaited<TState>,
    );

    const form = useForm<z.input<S>, unknown, z.output<S>>({
        // Naming `S` picks the Zod 4 overload; inferred, a generic schema matches the Zod 3 one.
        resolver: zodResolver<FieldValues, unknown, unknown, S>(schema),
        defaultValues: defaultFormValues,
    });

    const runAction = (values: z.output<S>) => {
        const formElement = formRef.current;
        if (!formElement) return;

        startTransition(() =>
            formAction(
                mergeValidatedValuesIntoFormData(
                    formElement,
                    values as FieldValues,
                ),
            ),
        );
    };

    const handleSubmit = (event?: BaseSyntheticEvent) =>
        form.handleSubmit(runAction)(event);

    return {
        form,
        formRef,
        formAction,
        handleSubmit,
        state,
        pending,
    };
};
