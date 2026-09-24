'use client';

import { useMemo, useState } from 'react';

import { CalendarPlus } from 'lucide-react';

import { EntityFormDialog } from '@/components/entity';
import {
    DateFieldFormField,
    InputFormField,
    SearchableSelectFormField,
    TextareaFormField,
    TimeRangeFormFields,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';

import { useDialogForm } from '@/hooks/use-dialog-form';

import type { SchoolDetails } from '../../../lib/schemas';
import { createTheorySession } from '../lib/actions';
import {
    theorySessionFormSchema,
    type TheoryInstructorOption,
} from '../lib/schemas';

/** The instructor is optional, but a class without one stays off every instructor's own view. */
export const TheorySessionForm = ({
    schoolSlug,
    instructorOptions,
    branchChoices,
}: {
    schoolSlug: string;
    instructorOptions: TheoryInstructorOption[];
    // The branches this office has to choose between; empty means
    // the backend files the class in the office's own branch by itself.
    branchChoices: SchoolDetails['branchChoices'];
}) => {
    const [open, setOpen] = useState(false);
    const schema = useMemo(
        () =>
            branchChoices.length > 0
                ? theorySessionFormSchema.refine(
                      (value) => Boolean(value.branchUuid),
                      {
                          path: ['branchUuid'],
                          message:
                              'Wybierz oddział, w którym odbędą się zajęcia.',
                      },
                  )
                : theorySessionFormSchema,
        [branchChoices.length],
    );
    const defaultFormValues = useMemo(
        () => ({
            schoolSlug,
            topic: '',
            location: '',
            date: '',
            startTime: '',
            endTime: '',
            notes: '',
            instructorUuid: '',
            branchUuid: '',
        }),
        [schoolSlug],
    );
    const { form, formRef, handleSubmit, pending } = useDialogForm({
        action: createTheorySession,
        schema,
        defaultFormValues,
        open,
        setOpen,
    });

    const instructorSelectOptions = instructorOptions.map((instructor) => ({
        value: instructor.uuid,
        label: instructor.name,
    }));

    return (
        <EntityFormDialog
            trigger={
                <Button size="sm" icon={CalendarPlus}>
                    Zaplanuj zajęcia
                </Button>
            }
            title="Nowe zajęcia teoretyczne"
            description="Termin, miejsce i godziny trafiają do harmonogramu zajęć teoretycznych kursu."
            submitLabel="Zaplanuj zajęcia"
            contentClassName="sm:max-w-lg"
            open={open}
            setOpen={setOpen}
            pending={pending}
            form={form}
            formRef={formRef}
            handleSubmit={handleSubmit}
        >
            <input
                type="hidden"
                value={schoolSlug}
                {...form.register('schoolSlug')}
            />
            <InputFormField
                control={form.control}
                name="topic"
                label="Temat zajęć"
                placeholder="Np. Znaki drogowe"
            />
            <InputFormField
                control={form.control}
                name="location"
                label="Miejsce zajęć"
                placeholder="Np. Sala 2, ul. Prosta 5"
            />
            <DateFieldFormField
                control={form.control}
                name="date"
                label="Dzień zajęć"
            />
            <TimeRangeFormFields
                control={form.control}
                fromName="startTime"
                toName="endTime"
                fromLabel="Godzina rozpoczęcia"
                toLabel="Godzina zakończenia"
            />
            <SearchableSelectFormField
                control={form.control}
                name="instructorUuid"
                label="Prowadzący (opcjonalnie)"
                placeholder="Wybierz prowadzącego"
                searchPlaceholder="Szukaj pracownika"
                emptyText="Nie znaleźliśmy takiego pracownika."
                clearOptionText="Bez przypisanego prowadzącego"
                options={instructorSelectOptions}
            />
            {branchChoices.length > 0 && (
                <SearchableSelectFormField
                    control={form.control}
                    name="branchUuid"
                    label="Oddział"
                    description="Pracujesz w kilku oddziałach, więc wskaż, w którym odbędą się zajęcia."
                    options={branchChoices.map((branch) => ({
                        value: branch.uuid,
                        label: branch.name,
                    }))}
                    placeholder="Wybierz oddział"
                    searchPlaceholder="Szukaj oddziału"
                    emptyText="Nie znaleźliśmy takiego oddziału."
                    showClearOption={false}
                />
            )}
            <TextareaFormField
                control={form.control}
                name="notes"
                label="Notatka (opcjonalnie)"
                textareaClassName="min-h-20"
            />
        </EntityFormDialog>
    );
};
