'use client';

import { useMemo, useState } from 'react';

import { Plus } from 'lucide-react';

import { formatDateInputValue } from '@/components/date-picker/date-utils';
import { EntityFormDialog } from '@/components/entity';
import { DateFieldFormField, InputFormField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';

import { useDialogForm } from '@/hooks/use-dialog-form';

import {
    addStudentInstallment,
    updateStudentInstallment,
} from '../lib/actions/installments';
import {
    courseInstallmentFormSchema,
    courseInstallmentUpdateFormSchema,
    type CourseInstallmentSummary,
} from '../lib/schemas/installment';

/**
 * Whole złote, and groszy are refused rather than rounded, so the schedule cannot drift.
 * The backend refuses to correct a paid instalment, so editing opens only from an unpaid row.
 */
export const StudentInstallmentDialog = ({
    schoolSlug,
    courseUuid,
    installment,
}: {
    schoolSlug: string;
    courseUuid: string;
    installment?: CourseInstallmentSummary['installments'][number];
}) => {
    const [open, setOpen] = useState(false);
    const defaultFormValues = useMemo(
        () => ({
            schoolSlug,
            courseUuid,
            installmentUuid: installment?.uuid ?? '',
            amount: installment ? String(installment.amount) : '',
            dueOn: installment ? formatDateInputValue(installment.dueOn) : '',
            note: installment?.note ?? '',
        }),
        [courseUuid, installment, schoolSlug],
    );

    const formState = useDialogForm({
        action: installment ? updateStudentInstallment : addStudentInstallment,
        schema: installment
            ? courseInstallmentUpdateFormSchema
            : courseInstallmentFormSchema,
        defaultFormValues,
        open,
        setOpen,
    });
    const { form } = formState;

    return (
        <EntityFormDialog
            isEditing={Boolean(installment)}
            trigger={
                installment ? undefined : (
                    <Button size="sm" variant="outline" icon={Plus}>
                        Dodaj ratę
                    </Button>
                )
            }
            title={installment ? 'Popraw ratę' : 'Nowa rata'}
            description={
                installment
                    ? 'Zmień kwotę, termin lub opis raty, zanim zostanie opłacona.'
                    : 'Zapisujesz to, co uzgodniono z kursantem. Wpłatę odnotujesz osobno, gdy pieniądze wpłyną.'
            }
            submitLabel={installment ? 'Zapisz zmiany' : 'Dodaj ratę'}
            contentClassName="sm:max-w-md"
            formState={formState}
        >
            {/* No hidden id inputs: the ids live in the default values, and the submit carries every validated value. */}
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
