'use client';

import { useMemo, useState } from 'react';

import { EntityFormDialog } from '@/components/entity';
import { DateFieldFormField, InputFormField } from '@/components/form-fields';

import { useDialogForm } from '@/hooks/use-dialog-form';
import { BRAND_NAME } from '@/lib/brand';
import { formatDate } from '@/lib/formatters/date';

import { grantStudentTheoryAccess } from '../lib/actions';
import { studentTheoryAccessFormSchema } from '../lib/schemas/enrollment';

export const StudentTheoryAccessDialog = ({
    schoolSlug,
    courseUuid,
    activeUntil,
}: {
    schoolSlug: string;
    courseUuid: string;
    activeUntil: string | null;
}) => {
    const [open, setOpen] = useState(false);
    const defaultFormValues = useMemo(
        () => ({ schoolSlug, courseUuid, expiresAt: '', reason: '' }),
        [courseUuid, schoolSlug],
    );

    const { form, formRef, handleSubmit, pending } = useDialogForm({
        action: grantStudentTheoryAccess,
        schema: studentTheoryAccessFormSchema,
        defaultFormValues,
        open,
        setOpen,
    });

    return (
        <EntityFormDialog
            isEditing={false}
            createTriggerLabel={
                activeUntil
                    ? 'Zmień termin dostępu do teorii'
                    : 'Otwórz dostęp do teorii'
            }
            title={
                activeUntil
                    ? 'Zmień termin dostępu do teorii'
                    : 'Otwórz kursantowi dostęp do teorii'
            }
            description={
                activeUntil
                    ? `Dostęp od szkoły trwa do ${formatDate(activeUntil)}. Nowa data zastąpi obecną, kursant nie dostanie drugiego dostępu.`
                    : `Dla kursanta, który zapłacił szkole poza ${BRAND_NAME}. Dostęp trwa do wskazanego dnia, a kursant widzi tę datę u siebie.`
            }
            submitLabel={activeUntil ? 'Zapisz nowy termin' : 'Otwórz dostęp'}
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
