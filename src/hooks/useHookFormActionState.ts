/*
 * Helper hook for managing Server Actions with React Hook Form.
 * Read more: https://ryanknight.io/posts/using-useactionstate-with-react-hook-form
 */

import { startTransition, useActionState, useRef } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type DefaultValues, type FieldValues } from 'react-hook-form';
import type { z } from 'zod';

import type { FormState } from '@/types/formState';

const initialState: FormState = {
    success: false,
};

type FormSchema = z.ZodType<unknown, FieldValues>;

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
        resolver: zodResolver(schema),
        defaultValues: defaultFormValues,
    });

    const runAction = () =>
        startTransition(() => formAction(new FormData(formRef.current!)));

    const handleSubmit = form.handleSubmit(runAction);

    return {
        form,
        formRef,
        formAction,
        handleSubmit,
        state,
        pending,
    };
};
