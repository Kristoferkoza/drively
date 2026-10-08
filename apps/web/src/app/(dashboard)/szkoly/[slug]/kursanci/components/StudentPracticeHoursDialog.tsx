'use client';

import { useMemo, useState } from 'react';

import { ClockPlus } from 'lucide-react';

import { EntityFormDialog } from '@/components/entity';
import { DateFieldFormField, InputFormField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';

import { useDialogForm } from '@/hooks/use-dialog-form';

import { addStudentPracticeHours } from '../lib/actions/practice-hours';
import { practiceHoursFormSchema } from '../lib/schemas/practice-hours';

// Online sale of extra hours is off until 2027, so the office records hours the
// learner bought at the desk; the amount, when given, raises the price and adds an instalment.
export const StudentPracticeHoursDialog = ({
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
            hours: '',
            reason: '',
            amount: '',
            dueOn: '',
        }),
        [courseUuid, schoolSlug],
    );
    const formState = useDialogForm({
        action: addStudentPracticeHours,
        schema: practiceHoursFormSchema,
        defaultFormValues,
        open,
        setOpen,
    });
    const { form } = formState;

    return (
        <EntityFormDialog
            isEditing={false}
            trigger={
                <Button size="sm" variant="outline" icon={ClockPlus}>
                    Dodaj godziny jazd
                </Button>
            }
            title="Dodaj godziny jazd"
            description="Limit praktyki kursu rośnie o podane godziny, a wpis zostaje w historii kursu. Jeśli kursant za nie płaci, podaj kwotę i termin raty: cena kursu wzrośnie o tę kwotę."
            submitLabel="Dodaj godziny jazd"
            contentClassName="sm:max-w-md"
            formState={formState}
        >
            <InputFormField
                control={form.control}
                name="hours"
                label="Liczba godzin"
                placeholder="2"
                inputMode="decimal"
            />
            <InputFormField
                control={form.control}
                name="reason"
                label="Powód"
                placeholder="Dodatkowe jazdy przed egzaminem"
            />
            <InputFormField
                control={form.control}
                name="amount"
                label="Kwota (zł, opcjonalnie)"
                placeholder="400"
                inputMode="decimal"
            />
            <DateFieldFormField
                control={form.control}
                name="dueOn"
                label="Termin raty"
            />
        </EntityFormDialog>
    );
};
