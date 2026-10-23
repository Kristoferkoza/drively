'use client';

import { useMemo, useState } from 'react';

import { Plus } from 'lucide-react';

import { EntityFormDialog } from '@/components/entity';
import { DateFieldFormField, InputFormField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';

import { useDialogForm } from '@/hooks/use-dialog-form';
import { BRAND_NAME } from '@/lib/brand';
import { formatDate, formatIsoDate } from '@/lib/formatters/date';

import { grantStudentTheoryAccess } from '../lib/actions/theory-access';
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

    const formState = useDialogForm({
        action: grantStudentTheoryAccess,
        schema: studentTheoryAccessFormSchema,
        defaultFormValues,
        open,
        setOpen,
    });
    const { form } = formState;

    return (
        <EntityFormDialog
            isEditing={false}
            // Outlined: an exception for a learner who paid the school directly,
            // not the card's main action.
            trigger={
                <Button size="sm" variant="outline" icon={Plus}>
                    {activeUntil
                        ? 'Zmień termin dostępu do teorii'
                        : 'Otwórz dostęp do teorii'}
                </Button>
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
            formState={formState}
        >
            <DateFieldFormField
                control={form.control}
                name="expiresAt"
                label="Dostęp do dnia"
                minValue={formatIsoDate(new Date())}
            />
            <InputFormField
                control={form.control}
                name="reason"
                label="Powód"
                placeholder="Kurs opłacony gotówką w biurze"
                description="Kursant zobaczy ten powód w kopii swoich danych pobranej z konta."
            />
        </EntityFormDialog>
    );
};
