'use client';

import { useMemo, useState } from 'react';

import { Plus } from 'lucide-react';

import { EntityFormDialog } from '@/components/entity';
import { DateFieldFormField, InputFormField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';

import { useDialogForm } from '@/hooks/use-dialog-form';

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

    const { form, formRef, handleSubmit, pending } = useDialogForm({
        action: addStudentInstallment,
        schema: courseInstallmentFormSchema,
        defaultFormValues,
        open,
        setOpen,
    });

    return (
        <EntityFormDialog
            trigger={
                <Button size="sm" variant="outline" icon={Plus}>
                    Dodaj ratę
                </Button>
            }
            title="Nowa rata"
            description="Zapisujesz to, co uzgodniono z kursantem. Wpłatę odnotujesz osobno, gdy pieniądze wpłyną."
            submitLabel="Dodaj ratę"
            contentClassName="sm:max-w-md"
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
        </EntityFormDialog>
    );
};
