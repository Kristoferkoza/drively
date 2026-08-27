'use client';

import { useMemo, useState } from 'react';

import { formatDateInputValue } from '@/components/date-picker/date-utils';
import { EntityFormDialog } from '@/components/entity';
import { DateFieldFormField, InputFormField } from '@/components/form-fields';

import { useCloseDialogOnSuccess } from '@/hooks/useCloseDialogOnSuccess';
import { useDialogFormReset } from '@/hooks/useDialogFormReset';
import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';

import { updateStudentInstallment } from '../lib/actions';
import {
    courseInstallmentUpdateFormSchema,
    type CourseInstallmentSummary,
} from '../lib/installmentSchemas';

/**
 * Correct one instalment already on the schedule (QA-WEB-025).
 *
 * The backend refuses the request once the instalment is paid
 * (`update_installment`), so this dialog only ever opens from an unpaid row;
 * "Cofnij wpłatę" on the paid state is the way back to an editable one.
 */
export const StudentInstallmentEditDialog = ({
    schoolSlug,
    courseUuid,
    installment,
}: {
    schoolSlug: string;
    courseUuid: string;
    installment: CourseInstallmentSummary['installments'][number];
}) => {
    const [open, setOpen] = useState(false);
    const defaultFormValues = useMemo(
        () => ({
            schoolSlug,
            courseUuid,
            installmentUuid: installment.uuid,
            amount: String(installment.amount),
            dueOn: formatDateInputValue(installment.dueOn),
            note: installment.note,
        }),
        [courseUuid, installment, schoolSlug],
    );

    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: updateStudentInstallment,
            schema: courseInstallmentUpdateFormSchema,
            defaultFormValues,
        });

    const closeDialogOnSuccess = useCloseDialogOnSuccess({ setOpen });

    useDialogFormReset({ form, open, values: defaultFormValues });
    useFormStateToast(state, { onSuccess: closeDialogOnSuccess });

    return (
        <EntityFormDialog
            isEditing
            createTriggerLabel="Popraw ratę"
            title="Popraw ratę"
            description="Zmień kwotę, termin lub opis raty, zanim zostanie opłacona."
            submitLabel="Zapisz zmiany"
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
            <input
                type="hidden"
                value={installment.uuid}
                {...form.register('installmentUuid')}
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
