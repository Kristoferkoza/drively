'use client';

import { useMemo, useState } from 'react';

import { CalendarPlus } from 'lucide-react';

import {
    DateFieldFormField,
    InputFormField,
    SearchableSelectFormField,
    TextareaFormField,
    TimeRangeFormFields,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useCloseDialogOnSuccess } from '@/hooks/use-close-dialog-on-success';
import { useDialogFormReset } from '@/hooks/use-dialog-form-reset';
import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';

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
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: createTheorySession,
            schema,
            defaultFormValues,
        });

    const closeDialogOnSuccess = useCloseDialogOnSuccess({ setOpen });

    useDialogFormReset({ form, open, values: defaultFormValues });

    useFormStateToast(state, { onSuccess: closeDialogOnSuccess });

    const instructorSelectOptions = instructorOptions.map((instructor) => ({
        value: instructor.uuid,
        label: instructor.name,
    }));

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm" icon={CalendarPlus}>
                    Zaplanuj zajęcia
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Nowe zajęcia teoretyczne</DialogTitle>
                    <DialogDescription>
                        Termin, miejsce i godziny trafiają do harmonogramu zajęć
                        teoretycznych kursu.
                    </DialogDescription>
                </DialogHeader>

                <Form {...form}>
                    <form
                        method="post"
                        ref={formRef}
                        onSubmit={handleSubmit}
                        className="space-y-4"
                        noValidate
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

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setOpen(false)}
                            >
                                Anuluj
                            </Button>
                            <Button type="submit" size="sm" disabled={pending}>
                                {pending && <Spinner />}
                                Zaplanuj zajęcia
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};
