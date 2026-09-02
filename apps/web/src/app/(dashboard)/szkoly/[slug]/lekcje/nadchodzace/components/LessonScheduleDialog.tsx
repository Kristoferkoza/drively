'use client';

import { useEffect, useMemo, useState } from 'react';

import { CalendarPlus, Edit } from 'lucide-react';

import { NoticeBox } from '@/components/NoticeBox';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useCloseDialogOnSuccess } from '@/hooks/useCloseDialogOnSuccess';
import { useDialogFormReset } from '@/hooks/useDialogFormReset';
import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import { applyFieldErrors } from '@/lib/forms/applyFieldErrors';
import type {
    DrivingLesson,
    LessonSchedulingOptions,
} from '@/lib/lesson/schemas';

import {
    createLessonAction,
    rescheduleLessonAction,
} from '../../lib/lesson-actions';
import { lessonScheduleSchema } from '../../lib/schemas';
import { LessonScheduleFields } from './LessonScheduleFields';
import { getDefaultLessonScheduleValues } from './lesson-schedule-defaults';

interface LessonScheduleDialogProps {
    schoolSlug: string;
    options: LessonSchedulingOptions;
    lesson?: DrivingLesson;
    defaultInstructorUuid?: string | null;
    triggerClassName?: string;
    /**
     * Open on mount, for links that carry the intent (L26-OPS-03): the inbox
     * sends the office here to schedule a first lesson, and landing on a page
     * with the dialog closed would put the step back.
     */
    defaultOpen?: boolean;
}

export const LessonScheduleDialog = ({
    schoolSlug,
    options,
    lesson,
    defaultInstructorUuid = null,
    triggerClassName,
    defaultOpen = false,
}: LessonScheduleDialogProps) => {
    const [open, setOpen] = useState(defaultOpen);
    const action = lesson ? rescheduleLessonAction : createLessonAction;
    const defaultFormValues = useMemo(
        () =>
            getDefaultLessonScheduleValues(
                schoolSlug,
                options,
                lesson,
                defaultInstructorUuid,
            ),
        [defaultInstructorUuid, lesson, options, schoolSlug],
    );

    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action,
            schema: lessonScheduleSchema,
            defaultFormValues,
        });
    const TriggerIcon = lesson ? Edit : CalendarPlus;

    useDialogFormReset({ form, open, values: defaultFormValues });

    useEffect(() => {
        applyFieldErrors(form, state.fieldErrors, {
            schoolSlug: 'schoolSlug',
            lessonUuid: 'lessonUuid',
            lessonSourceKey: 'lessonSourceKey',
            enrollmentUuid: 'lessonSourceKey',
            drivingHourBalanceUuid: 'lessonSourceKey',
            instructorUuid: 'instructorUuid',
            vehicleUuid: 'vehicleUuid',
            category: 'category',
            lessonDate: 'lessonDate',
            startTime: 'startTime',
            startsAt: 'lessonDate',
            durationMinutes: 'durationMinutes',
            endsAt: 'durationMinutes',
            practiceUnits: 'durationMinutes',
            topic: 'topic',
            startLocation: 'startLocation',
            startLocationNote: 'startLocationNote',
            requiresStudentConfirmation: 'requiresStudentConfirmation',
        });
    }, [form, state.fieldErrors]);

    const closeDialogOnSuccess = useCloseDialogOnSuccess({ setOpen });

    useFormStateToast(state, {
        onSuccess: closeDialogOnSuccess,
    });

    const requiresStudentConfirmation =
        form.watch('requiresStudentConfirmation') === true;

    // QA-WEB-001: the backend already offers a recovery for this rejection on
    // the calendar's drag-to-reschedule flow (a one-off availability
    // exception); this dialog gets the same choice instead of a dead end.
    const needsAvailability = state.needsAvailability === true;
    const confirmExtendAvailability = () => {
        form.setValue('extendAvailability', true);
        void handleSubmit();
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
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
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>
                        {lesson ? 'Zmień termin jazdy' : 'Zaplanuj jazdę'}
                    </DialogTitle>
                    <DialogDescription>
                        {lesson
                            ? 'Zmień termin, pojazd, temat albo lokalizację jazdy. Kursant i instruktor pozostają przypisani do tej lekcji.'
                            : 'Wybierz kursanta, instruktora, pojazd i termin. Liczba godzin praktyki zostanie wyliczona z czasu trwania jazdy.'}
                    </DialogDescription>
                </DialogHeader>

                <Form {...form}>
                    <form
                        method="post"
                        ref={formRef}
                        onSubmit={handleSubmit}
                        className="space-y-5"
                        noValidate
                    >
                        <LessonScheduleFields
                            form={form}
                            schoolSlug={schoolSlug}
                            options={options}
                            lesson={lesson}
                        >
                            {({ canSubmit }) => (
                                <>
                                    {needsAvailability && (
                                        <NoticeBox
                                            variant="warning"
                                            size="sm"
                                            title="Termin poza dostępnością instruktora"
                                            description={`Ten termin wykracza poza dostępność instruktora. Dodać tu jednorazową dostępność i mimo to ${lesson ? 'przenieść' : 'zaplanować'} jazdę?`}
                                        />
                                    )}
                                    <DialogFooter>
                                        {needsAvailability && (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                disabled={!canSubmit || pending}
                                                onClick={
                                                    confirmExtendAvailability
                                                }
                                            >
                                                {pending && <Spinner />}
                                                {lesson
                                                    ? 'Dodaj dostępność i przenieś'
                                                    : 'Dodaj dostępność i zaplanuj'}
                                            </Button>
                                        )}
                                        <Button
                                            type="submit"
                                            disabled={!canSubmit}
                                            loading={pending}
                                        >
                                            {lesson
                                                ? 'Zmień termin'
                                                : requiresStudentConfirmation
                                                  ? 'Wyślij propozycję'
                                                  : 'Zaplanuj'}
                                        </Button>
                                    </DialogFooter>
                                </>
                            )}
                        </LessonScheduleFields>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};
