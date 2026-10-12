'use client';

import { useMemo, useState } from 'react';

import { Cake } from 'lucide-react';

import { EntityFormDialog } from '@/components/entity';
import { DateFieldFormField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';

import { useDialogForm } from '@/hooks/use-dialog-form';

import { setStudentBirthDate } from '../lib/actions/course';
import { studentBirthDateFormSchema } from '../lib/schemas/enrollment';

// Only while the account has no date: the one it has may be its owner's, so
// the office fills a gap and the learner corrects a value in their profile.
export const StudentBirthDateDialog = ({
    schoolSlug,
    courseUuid,
    hasBirthDate,
}: {
    schoolSlug: string;
    courseUuid: string;
    hasBirthDate: boolean;
}) => {
    const [open, setOpen] = useState(false);
    const defaultFormValues = useMemo(
        () => ({ schoolSlug, courseUuid, birthDate: '' }),
        [courseUuid, schoolSlug],
    );

    const formState = useDialogForm({
        action: setStudentBirthDate,
        schema: studentBirthDateFormSchema,
        defaultFormValues,
        open,
        setOpen,
    });

    // Mounted after the save too: the refreshed card carries the date in the
    // same render as the answer, and an unmounted form would drop its toast.
    if (hasBirthDate) return null;

    return (
        <EntityFormDialog
            isEditing={false}
            trigger={
                <Button size="sm" variant="outline" icon={Cake}>
                    Uzupełnij datę urodzenia
                </Button>
            }
            title="Uzupełnij datę urodzenia"
            description="Niepełnoletni kursant potrzebuje zgody rodzica lub opiekuna. Zapisanej daty nie zmienisz, poprawić ją może sam kursant w swoim profilu."
            submitLabel="Zapisz datę urodzenia"
            formState={formState}
        >
            <DateFieldFormField
                control={formState.form.control}
                name="birthDate"
                label="Data urodzenia"
            />
        </EntityFormDialog>
    );
};
