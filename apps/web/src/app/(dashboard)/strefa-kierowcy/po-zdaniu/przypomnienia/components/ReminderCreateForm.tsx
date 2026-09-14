'use client';

import { useEffect } from 'react';

import {
    DatePickerFormField,
    InputFormField,
    SingleSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';
import { applyFieldErrors } from '@/lib/forms/apply-field-errors';

import { createReminder } from '../../../lib/actions/reminders';
import {
    reminderFormSchema,
    type ReminderFormData,
} from '../../../lib/schemas';
import {
    REMINDER_TYPE_OPTIONS,
    REPEAT_INTERVAL_OPTIONS,
} from './reminder-options';

const REMINDER_FORM_DEFAULT_VALUES: ReminderFormData = {
    title: '',
    reminderType: 'OC_INSURANCE',
    dueDate: '',
    notifyDaysBefore: 7,
    repeatIntervalMonths: null,
    note: '',
};

export const ReminderCreateForm = () => {
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: createReminder,
            schema: reminderFormSchema,
            defaultFormValues: REMINDER_FORM_DEFAULT_VALUES,
        });

    useFormStateToast(state);

    useEffect(() => {
        if (!state.success) return;
        form.reset(REMINDER_FORM_DEFAULT_VALUES);
    }, [form, state]);

    useEffect(() => {
        applyFieldErrors(form, state.fieldErrors, {
            title: 'title',
            reminderType: 'reminderType',
            dueDate: 'dueDate',
            notifyDaysBefore: 'notifyDaysBefore',
            repeatIntervalMonths: 'repeatIntervalMonths',
            note: 'note',
        });
    }, [form, state]);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Nowe przypomnienie</CardTitle>
            </CardHeader>
            <CardContent>
                <Form {...form}>
                    <form
                        method="post"
                        ref={formRef}
                        onSubmit={handleSubmit}
                        className="space-y-6"
                        noValidate
                    >
                        <div className="grid gap-4 lg:grid-cols-2">
                            <InputFormField
                                control={form.control}
                                name="title"
                                label="Nazwa"
                                placeholder="np. OC samochodu"
                            />
                            <SingleSelectFormField
                                control={form.control}
                                name="reminderType"
                                label="Typ terminu"
                                options={REMINDER_TYPE_OPTIONS}
                                showClearOption={false}
                            />
                            <DatePickerFormField
                                control={form.control}
                                name="dueDate"
                                label="Termin"
                            />
                            <InputFormField
                                control={form.control}
                                name="notifyDaysBefore"
                                label="Przypomnij ile dni wcześniej"
                                type="number"
                                min={0}
                                max={60}
                            />
                            <SingleSelectFormField
                                control={form.control}
                                name="repeatIntervalMonths"
                                label="Powtarzanie"
                                options={REPEAT_INTERVAL_OPTIONS}
                                placeholder="Bez powtarzania"
                                clearOptionText="Bez powtarzania"
                            />
                            <TextareaFormField
                                control={form.control}
                                name="note"
                                label="Notatka"
                                placeholder="np. Sprawdzić ofertę ubezpieczenia i termin w dowodzie rejestracyjnym."
                                rows={3}
                                className="lg:col-span-2"
                            />
                        </div>
                        <div className="flex justify-end">
                            <Button type="submit" disabled={pending}>
                                {pending && <Spinner />}
                                Dodaj przypomnienie
                            </Button>
                        </div>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
};
