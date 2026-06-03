'use client';

import { useEffect, useMemo } from 'react';

import { Plus, Save, Trash2 } from 'lucide-react';
import { useFieldArray } from 'react-hook-form';
import { toast } from 'sonner';

import {
    BoolSelectFormField,
    DatePickerFormField,
    InputFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { TimeInput } from '@/components/inputs/TimeInput';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import type { AvailabilityDateException } from '@/lib/availability';
import type { FormState } from '@/types/formState';
import { formatIsoDate } from '@/utils/date';

import {
    availabilityDateExceptionsFormSchema,
    type AvailabilityDateExceptionsFormInput,
} from '../../lib/availability-schemas';

interface EditableAvailabilityDateException {
    uuid?: string;
    date: string;
    from: string;
    to: string;
    isAvailable: boolean;
    note: string;
}

const sortDateExceptions = (
    rows: EditableAvailabilityDateException[],
): EditableAvailabilityDateException[] =>
    [...rows].sort((first, second) => {
        if (first.date === second.date) {
            return first.from.localeCompare(second.from);
        }
        return first.date.localeCompare(second.date);
    });

const normalizeDateException = (
    exception: AvailabilityDateException,
): EditableAvailabilityDateException => ({
    ...exception,
    date: formatIsoDate(exception.date),
});

const createEmptyException = (): EditableAvailabilityDateException => ({
    date: '',
    from: '08:00',
    to: '16:00',
    isAvailable: false,
    note: '',
});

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

    useEffect(() => {
        if (!state.message) return;

        if (state.success) {
            toast.success(state.message);
        } else {
            toast.error(state.message);
        }
    }, [state.message, state.success]);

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

                        <div className="space-y-3">
                            {fields.length === 0 ? (
                                <div className="text-muted-foreground rounded-xl border border-dashed p-4 text-sm">
                                    {emptyMessage}
                                </div>
                            ) : null}

                            {fields.map((field, index) => (
                                <div
                                    key={field.id}
                                    className="space-y-3 rounded-xl border p-3"
                                >
                                    <input
                                        type="hidden"
                                        {...form.register(
                                            `exceptions.${index}.uuid`,
                                        )}
                                    />

                                    <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_9rem_9rem_10rem_auto] md:items-end">
                                        <DatePickerFormField
                                            control={form.control}
                                            name={`exceptions.${index}.date`}
                                            label="Data"
                                            placeholder="Wybierz datę"
                                            required
                                        />

                                        <InputFormField
                                            control={form.control}
                                            name={`exceptions.${index}.from`}
                                            label="Od"
                                            inputComponent={TimeInput}
                                            required
                                        />

                                        <InputFormField
                                            control={form.control}
                                            name={`exceptions.${index}.to`}
                                            label="Do"
                                            inputComponent={TimeInput}
                                            required
                                        />

                                        <BoolSelectFormField
                                            control={form.control}
                                            name={`exceptions.${index}.isAvailable`}
                                            label="Typ"
                                            optionLabels={{
                                                false: 'Niedostępność',
                                                true: 'Dodatkowa dostępność',
                                            }}
                                            showClearOption={false}
                                        />

                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="circle"
                                            className="md:mb-0"
                                            onClick={() => remove(index)}
                                            aria-label="Usuń wyjątek dostępności"
                                        >
                                            <Trash2
                                                className="size-4 shrink-0"
                                                aria-hidden="true"
                                            />
                                        </Button>
                                    </div>

                                    <TextareaFormField
                                        control={form.control}
                                        name={`exceptions.${index}.note`}
                                        label="Notatka"
                                        placeholder="Np. urlop instruktora, zamknięcie szkoły, dodatkowy dyżur"
                                    />
                                </div>
                            ))}
                        </div>

                        <div className="flex flex-col gap-2 sm:flex-row sm:justify-between">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => append(createEmptyException())}
                            >
                                <Plus className="size-4" aria-hidden="true" />
                                Dodaj wyjątek
                            </Button>

                            <Button type="submit" disabled={pending}>
                                {pending ? (
                                    <Spinner />
                                ) : (
                                    <Save
                                        className="size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                )}
                                Zapisz wyjątki
                            </Button>
                        </div>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
};
