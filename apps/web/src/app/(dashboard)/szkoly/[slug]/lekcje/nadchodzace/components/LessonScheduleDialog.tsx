'use client';

import { useEffect, useMemo, useState } from 'react';

import { CalendarPlus, Edit } from 'lucide-react';

import { EntityFormDialog } from '@/components/entity';
import { Button } from '@/components/ui/button';

import { useDialogForm } from '@/hooks/use-dialog-form';
import { applyFieldErrors } from '@/lib/forms/apply-field-errors';
import type {
    DrivingLesson,
    LessonSchedulingOptions,
} from '@/lib/lesson/schemas';

import {
    createLessonAction,
    rescheduleLessonAction,
} from '../../lib/actions/lesson';
import { LESSON_SCHEDULE_FORM_FIELDS } from '../../lib/lesson-action-errors';
import { lessonScheduleSchema } from '../../lib/schemas';
import { LessonScheduleDialogFooter } from './LessonScheduleDialogFooter';
import { LessonScheduleFields } from './LessonScheduleFields';
import { getDefaultLessonScheduleValues } from './lesson-schedule-defaults';

interface LessonScheduleDialogProps {
    schoolSlug: string;
    options: LessonSchedulingOptions;
    lesson?: DrivingLesson;
    defaultInstructorUuid?: string | null;
    /** Set by the learner card, which opens the dialog for its own course. */
    defaultLessonSourceKey?: string;
    triggerClassName?: string;
    /** Open on mount for links carrying the intent: the inbox sends the office here to schedule. */
    defaultOpen?: boolean;
    canInviteStudents?: boolean;
}

export const LessonScheduleDialog = ({
    schoolSlug,
    options,
    lesson,
    defaultInstructorUuid = null,
    defaultLessonSourceKey,
    triggerClassName,
    defaultOpen = false,
    canInviteStudents = false,
}: LessonScheduleDialogProps) => {
    const [open, setOpen] = useState(defaultOpen);
    const action = lesson ? rescheduleLessonAction : createLessonAction;
    const defaultFormValues = useMemo(
        () =>
            getDefaultLessonScheduleValues(schoolSlug, options, lesson, {
                lessonSourceKey: defaultLessonSourceKey,
                instructorUuid: defaultInstructorUuid,
            }),
        [
            defaultInstructorUuid,
            defaultLessonSourceKey,
            lesson,
            options,
            schoolSlug,
        ],
    );

    const formState = useDialogForm({
        action,
        schema: lessonScheduleSchema,
        defaultFormValues,
        open,
        setOpen,
    });
    const { form, state } = formState;
    const TriggerIcon = lesson ? Edit : CalendarPlus;

    useEffect(() => {
        applyFieldErrors(form, state.fieldErrors, LESSON_SCHEDULE_FORM_FIELDS);
    }, [form, state.fieldErrors]);

    const requiresStudentConfirmation =
        form.watch('requiresStudentConfirmation') === true;

    return (
        <EntityFormDialog
            trigger={
                <Button
                    size="sm"
                    variant={lesson ? 'outline' : 'default'}
                    className={triggerClassName}
                >
                    <TriggerIcon
                        className="size-4 shrink-0"
                        aria-hidden="true"
                    />
                    {lesson ? 'Zmień termin' : 'Zaplanuj jazdę'}
                </Button>
            }
            title={lesson ? 'Zmień termin jazdy' : 'Zaplanuj jazdę'}
            description={
                lesson
                    ? 'Zmień termin, pojazd, temat albo lokalizację jazdy. Kursant i instruktor pozostają przypisani do tej lekcji.'
                    : 'Wybierz kursanta, instruktora, pojazd i termin. Liczba godzin praktyki zostanie wyliczona z czasu trwania jazdy.'
            }
            contentClassName="sm:max-w-2xl"
            formState={formState}
        >
            <LessonScheduleFields
                form={form}
                schoolSlug={schoolSlug}
                options={options}
                lesson={lesson}
                canInviteStudents={canInviteStudents}
            >
                {({ canSubmit }) => (
                    <LessonScheduleDialogFooter
                        canSubmit={canSubmit}
                        formState={formState}
                        noticeDescription={`Ten termin wykracza poza dostępność instruktora. Dodać tu jednorazową dostępność i mimo to ${lesson ? 'przenieść' : 'zaplanować'} jazdę?`}
                        extendLabel={
                            lesson
                                ? 'Dodaj dostępność i przenieś'
                                : 'Dodaj dostępność i zaplanuj'
                        }
                        submitLabel={
                            lesson
                                ? 'Zmień termin'
                                : requiresStudentConfirmation
                                  ? 'Wyślij propozycję'
                                  : 'Zaplanuj'
                        }
                    />
                )}
            </LessonScheduleFields>
        </EntityFormDialog>
    );
};
