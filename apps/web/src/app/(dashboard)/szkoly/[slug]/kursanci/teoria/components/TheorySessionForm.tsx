'use client';

import { useMemo, useState } from 'react';

import { CalendarPlus } from 'lucide-react';

import {
    DateFieldFormField,
    InputFormField,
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

import { useCloseDialogOnSuccess } from '@/hooks/useCloseDialogOnSuccess';
import { useDialogFormReset } from '@/hooks/useDialogFormReset';
import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';

import { createTheorySession } from '../lib/actions';
import { theorySessionFormSchema } from '../lib/schemas';

/**
 * Schedule a theory class (L26-TEO-01).
 *
 * The dialog asks for exactly what the act expects of the schedule — topic,
 * place, day and the two hours — and nothing else; anything further is a note.
 */
export const TheorySessionForm = ({ schoolSlug }: { schoolSlug: string }) => {
    const [open, setOpen] = useState(false);
    const defaultFormValues = useMemo(
        () => ({
            schoolSlug,
            topic: '',
            location: '',
            date: '',
            startTime: '',
            endTime: '',
            notes: '',
        }),
        [schoolSlug],
    );
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: createTheorySession,
            schema: theorySessionFormSchema,
            defaultFormValues,
        });

    const closeDialogOnSuccess = useCloseDialogOnSuccess({ setOpen });

    useDialogFormReset({ form, open, values: defaultFormValues });

    useFormStateToast(state, { onSuccess: closeDialogOnSuccess });

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm">
                    <CalendarPlus className="size-4" aria-hidden="true" />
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
