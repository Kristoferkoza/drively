'use client';

import { useMemo, useState } from 'react';

import { EntityFormDialog } from '@/components/entity';
import { InputFormField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';

import { useDialogForm } from '@/hooks/use-dialog-form';

import { setInstructorHourlyRateAction } from '../../lib/actions';
import { instructorRateFormSchema } from '../../lib/schemas/instructor-rate';

interface InstructorRateDialogProps {
    schoolSlug: string;
    instructorUuid: string;
    instructorName: string;
    hourlyRate: number | null;
    triggerLabel: string;
}

export const InstructorRateDialog = ({
    schoolSlug,
    instructorUuid,
    instructorName,
    hourlyRate,
    triggerLabel,
}: InstructorRateDialogProps) => {
    const [open, setOpen] = useState(false);
    const defaultFormValues = useMemo(
        () => ({
            schoolSlug,
            instructorUuid,
            hourlyRate: hourlyRate === null ? '' : String(hourlyRate),
        }),
        [hourlyRate, instructorUuid, schoolSlug],
    );

    const formState = useDialogForm({
        action: setInstructorHourlyRateAction,
        schema: instructorRateFormSchema,
        defaultFormValues,
        open,
        setOpen,
    });

    return (
        <EntityFormDialog
            isEditing={hourlyRate !== null}
            trigger={
                <Button type="button" size="xs" variant="link">
                    {triggerLabel}
                </Button>
            }
            title={`Stawka godzinowa: ${instructorName}`}
            // The amount is computed from the current rate, so a change reprices every period.
            description="Kwota za godzinę jazdy w pełnych złotych. Zmiana przelicza wypłaty we wszystkich okresach; puste pole usuwa stawkę."
            submitLabel="Zapisz stawkę"
            formState={formState}
        >
            <InputFormField
                control={formState.form.control}
                name="hourlyRate"
                label="Stawka za godzinę (zł)"
                inputMode="numeric"
            />
        </EntityFormDialog>
    );
};
