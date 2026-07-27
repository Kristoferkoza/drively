'use client';

import { useMemo, useState } from 'react';

import { Plus } from 'lucide-react';

import { DateFieldFormField, InputFormField } from '@/components/form-fields';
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

import { addStudentInstallment } from '../lib/actions';
import { courseInstallmentFormSchema } from '../lib/installmentSchemas';

/**
 * Agree one instalment with the student (L26-FIN-02).
 *
 * The amount is entered and stored in whole złote, the unit every other amount
 * in the product uses. Groszy are refused by the form rather than rounded, so
 * the schedule cannot drift from what the school agreed with the student.
 */
export const StudentInstallmentForm = ({
    schoolSlug,
    courseUuid,
}: {
    schoolSlug: string;
    courseUuid: string;
}) => {
    const [open, setOpen] = useState(false);
    const defaultFormValues = useMemo(
        () => ({
            schoolSlug,
            courseUuid,
            amount: '',
            dueOn: '',
            note: '',
        }),
        [courseUuid, schoolSlug],
    );

    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: addStudentInstallment,
            schema: courseInstallmentFormSchema,
            defaultFormValues,
        });

    const closeDialogOnSuccess = useCloseDialogOnSuccess({ setOpen });

    useDialogFormReset({ form, open, values: defaultFormValues });
    useFormStateToast(state, { onSuccess: closeDialogOnSuccess });

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm" variant="outline">
                    <Plus className="size-4" aria-hidden="true" />
                    Dodaj ratę
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Nowa rata</DialogTitle>
                    <DialogDescription>
                        Zapisujesz to, co uzgodniono z kursantem. Wpłatę
                        odnotujesz osobno, gdy pieniądze wpłyną.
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
                        <input
                            type="hidden"
                            value={courseUuid}
                            {...form.register('courseUuid')}
                        />
                        <InputFormField
                            control={form.control}
                            name="amount"
                            label="Kwota (zł)"
                            placeholder="1200"
                            inputMode="decimal"
                        />
                        <DateFieldFormField
                            control={form.control}
                            name="dueOn"
                            label="Termin płatności"
                        />
                        <InputFormField
                            control={form.control}
                            name="note"
                            label="Opis (opcjonalnie)"
                            placeholder="Zaliczka"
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
                                Dodaj ratę
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};
