'use client';

import { useEffect, useState } from 'react';

import { History } from 'lucide-react';

import { EntityFormDialog } from '@/components/entity';
import { Button } from '@/components/ui/button';

import { useDialogForm } from '@/hooks/use-dialog-form';
import { applyFieldErrors } from '@/lib/forms/apply-field-errors';
import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';

import { recordBackdatedLessonAction } from '../../lib/actions/lesson';
import { BACKDATED_LESSON_FORM_FIELDS } from '../../lib/lesson-action-errors';
import { backdatedLessonScheduleSchema } from '../../lib/schemas';
import { LessonBackdatedScheduleFields } from './LessonBackdatedScheduleFields';
import { LessonScheduleDialogFooter } from './LessonScheduleDialogFooter';
import { getDefaultLessonScheduleValues } from './lesson-schedule-defaults';

interface LessonBackdatedScheduleDialogProps {
    schoolSlug: string;
    options: LessonSchedulingOptions;
}

// Reuses the ordinary dialog's default-picking rather than re-deriving it; only
// `completionNote` is specific to a backdated entry.
const getDefaultBackdatedFormValues = (
    schoolSlug: string,
    options: LessonSchedulingOptions,
) => ({
    ...getDefaultLessonScheduleValues(schoolSlug, options),
    completionNote: '',
});

/** Separate from scheduling, so that dialog never has to offer a past date to anyone. */
export const LessonBackdatedScheduleDialog = ({
    schoolSlug,
    options,
}: LessonBackdatedScheduleDialogProps) => {
    const [open, setOpen] = useState(false);
    const defaultFormValues = getDefaultBackdatedFormValues(
        schoolSlug,
        options,
    );

    const formState = useDialogForm({
        action: recordBackdatedLessonAction,
        schema: backdatedLessonScheduleSchema,
        defaultFormValues,
        open,
        setOpen,
    });
    const { form, state } = formState;

    useEffect(() => {
        applyFieldErrors(form, state.fieldErrors, BACKDATED_LESSON_FORM_FIELDS);
    }, [form, state.fieldErrors]);

    return (
        <EntityFormDialog
            trigger={
                <Button size="sm" variant="outline" icon={History}>
                    Wpisz jazdę, która się odbyła
                </Button>
            }
            title="Wpisz jazdę, która się odbyła"
            description="Ta jazda już się odbyła. Zapiszemy ją od razu jako zakończoną i oznaczymy w historii jako dodaną później."
            contentClassName="sm:max-w-2xl"
            formState={formState}
        >
            <LessonBackdatedScheduleFields
                form={form}
                schoolSlug={schoolSlug}
                options={options}
            >
                {({ canSubmit }) => (
                    <LessonScheduleDialogFooter
                        canSubmit={canSubmit}
                        formState={formState}
                        noticeDescription="Ten termin wykracza poza dostępność instruktora. Dodać tu jednorazową dostępność i mimo to zapisać jazdę?"
                        extendLabel="Dodaj dostępność i zapisz mimo to"
                        submitLabel="Zapisz jazdę"
                    />
                )}
            </LessonBackdatedScheduleFields>
        </EntityFormDialog>
    );
};
