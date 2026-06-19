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
import { AvailabilityDateExceptionsActions } from './date-exceptions/AvailabilityDateExceptionsActions';
import { AvailabilityDateExceptionsList } from './date-exceptions/AvailabilityDateExceptionsList';
import {
    createEmptyException,
    normalizeDateException,
    sortDateExceptions,
} from './date-exceptions/dateExceptionHelpers';

type AvailabilityAction = (
    state: FormState,
    formData: FormData,
) => Promise<FormState>;

interface AvailabilityDateExceptionsEditorProps {
    schoolUuid: string;
    title: string;
    description: string;
    emptyMessage: string;
    exceptions: AvailabilityDateException[];
    action: AvailabilityAction;
}

export const AvailabilityDateExceptionsEditor = ({
    schoolUuid,
    title,
    description,
    emptyMessage,
    exceptions,
    action,
}: AvailabilityDateExceptionsEditorProps) => {
    const defaultFormValues = useMemo<AvailabilityDateExceptionsFormInput>(
        () => ({
            schoolUuid,
            exceptions: sortDateExceptions(
                exceptions.map(normalizeDateException),
            ),
        }),
        [exceptions, schoolUuid],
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
                        ref={formRef}
                        onSubmit={handleSubmit}
                        className="space-y-4"
                        noValidate
                    >
                        <input type="hidden" {...form.register('schoolUuid')} />

                        <AvailabilityDateExceptionsList
                            form={form}
                            fields={fields}
                            emptyMessage={emptyMessage}
                            onRemove={remove}
                        />

                        <AvailabilityDateExceptionsActions
                            pending={pending}
                            onAppend={append}
                            createRow={createEmptyException}
                        />
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
};
