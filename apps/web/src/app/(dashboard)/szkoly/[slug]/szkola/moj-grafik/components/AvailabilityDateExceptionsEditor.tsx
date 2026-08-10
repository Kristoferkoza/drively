'use client';

import { useEffect, useMemo } from 'react';

import { useFieldArray } from 'react-hook-form';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form } from '@/components/ui/form';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import type { AvailabilityDateException } from '@/lib/availability';
import type { FormState } from '@/types/formState';

import {
    availabilityDateExceptionsFormSchema,
    type AvailabilityDateExceptionsFormInput,
} from '../../../lib/availability-schemas';
import type { AvailabilityDateExceptionRowLabels } from './date-exceptions/AvailabilityDateExceptionRow';
import {
    AvailabilityDateExceptionsActions,
    type AvailabilityDateExceptionPreset,
} from './date-exceptions/AvailabilityDateExceptionsActions';
import { AvailabilityDateExceptionsList } from './date-exceptions/AvailabilityDateExceptionsList';
import {
    normalizeDateException,
    sortDateExceptions,
} from './date-exceptions/dateExceptionHelpers';

type AvailabilityAction = (
    state: FormState,
    formData: FormData,
) => Promise<FormState>;

const defaultRowLabels: AvailabilityDateExceptionRowLabels = {
    date: 'Data',
    from: 'Od',
    to: 'Do',
    type: 'Typ',
    unavailable: 'Niedostępność',
    available: 'Dodatkowy termin',
    note: 'Notatka',
    notePlaceholder:
        'Np. urlop instruktora, zamknięcie szkoły, dodatkowy dyżur',
    removeAriaLabel: 'Usuń wyjątek dostępności',
};

const defaultAddPresets: AvailabilityDateExceptionPreset[] = [
    {
        label: 'Dodaj wyjątek',
        preset: 'empty',
    },
];

interface AvailabilityDateExceptionsEditorProps {
    schoolSlug: string;
    title: string;
    description: string;
    emptyMessage: string;
    exceptions: AvailabilityDateException[];
    action: AvailabilityAction;
    addPresets?: AvailabilityDateExceptionPreset[];
    rowLabels?: AvailabilityDateExceptionRowLabels;
    saveButtonLabel?: string;
}

export const AvailabilityDateExceptionsEditor = ({
    schoolSlug,
    title,
    description,
    emptyMessage,
    exceptions,
    action,
    addPresets = defaultAddPresets,
    rowLabels = defaultRowLabels,
    saveButtonLabel = 'Zapisz wyjątki',
}: AvailabilityDateExceptionsEditorProps) => {
    const defaultFormValues = useMemo<AvailabilityDateExceptionsFormInput>(
        () => ({
            schoolSlug,
            exceptions: sortDateExceptions(
                exceptions.map(normalizeDateException),
            ),
        }),
        [exceptions, schoolSlug],
    );

    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action,
            schema: availabilityDateExceptionsFormSchema,
            defaultFormValues,
        });

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: 'exceptions',
    });

    useEffect(() => {
        form.reset(defaultFormValues);
    }, [defaultFormValues, form]);

    useFormStateToast(state);

    return (
        <Card>
            <CardHeader>
                <CardTitle>{title}</CardTitle>
                <p className="text-muted-foreground text-sm">{description}</p>
            </CardHeader>
            <CardContent>
                <Form {...form}>
                    <form
                        method="post"
                        ref={formRef}
                        onSubmit={handleSubmit}
                        className="space-y-4"
                        noValidate
                    >
                        <input type="hidden" {...form.register('schoolSlug')} />

                        <AvailabilityDateExceptionsList
                            form={form}
                            fields={fields}
                            emptyMessage={emptyMessage}
                            rowLabels={rowLabels}
                            onRemove={remove}
                        />

                        <AvailabilityDateExceptionsActions
                            pending={pending}
                            onAppend={append}
                            addPresets={addPresets}
                            saveButtonLabel={saveButtonLabel}
                        />
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
};
