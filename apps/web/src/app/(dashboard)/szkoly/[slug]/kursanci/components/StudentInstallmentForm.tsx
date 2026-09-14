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

import { useCloseDialogOnSuccess } from '@/hooks/use-close-dialog-on-success';
import { useDialogFormReset } from '@/hooks/use-dialog-form-reset';
import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';

import { addStudentInstallment } from '../lib/actions';
import { courseInstallmentFormSchema } from '../lib/schemas/installment';

/** Whole złote, and groszy are refused rather than rounded, so the schedule cannot drift. */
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
                <Button size="sm" variant="outline" icon={Plus}>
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
