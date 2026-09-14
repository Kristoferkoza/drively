'use client';

import { useMemo, useState } from 'react';

import { EntityFormDialog } from '@/components/entity';
import { DateFieldFormField, InputFormField } from '@/components/form-fields';

import { useCloseDialogOnSuccess } from '@/hooks/use-close-dialog-on-success';
import { useDialogFormReset } from '@/hooks/use-dialog-form-reset';
import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';
import { BRAND_NAME } from '@/lib/brand';

import { grantStudentTheoryAccess } from '../lib/actions';
import { studentTheoryAccessFormSchema } from '../lib/schemas/enrollment';

export const StudentTheoryAccessDialog = ({
    schoolSlug,
    courseUuid,
}: {
    schoolSlug: string;
    courseUuid: string;
}) => {
    const [open, setOpen] = useState(false);
    const defaultFormValues = useMemo(
        () => ({ schoolSlug, courseUuid, expiresAt: '', reason: '' }),
        [courseUuid, schoolSlug],
    );

    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: grantStudentTheoryAccess,
            schema: studentTheoryAccessFormSchema,
            defaultFormValues,
        });

    const closeDialogOnSuccess = useCloseDialogOnSuccess({ setOpen });

    useDialogFormReset({ form, open, values: defaultFormValues });
    useFormStateToast(state, { onSuccess: closeDialogOnSuccess });

    return (
        <EntityFormDialog
            isEditing={false}
            createTriggerLabel="Otwórz dostęp do teorii"
            title="Otwórz kursantowi dostęp do teorii"
            description={`Dla kursanta, który zapłacił szkole poza ${BRAND_NAME}. Dostęp trwa do wskazanego dnia, a kursant widzi tę datę u siebie.`}
            submitLabel="Otwórz dostęp"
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
            <DateFieldFormField
                control={form.control}
                name="expiresAt"
                label="Dostęp do dnia"
            />
            <InputFormField
                control={form.control}
                name="reason"
                label="Powód"
                placeholder="Kurs opłacony gotówką w biurze"
            />
        </EntityFormDialog>
    );
};
