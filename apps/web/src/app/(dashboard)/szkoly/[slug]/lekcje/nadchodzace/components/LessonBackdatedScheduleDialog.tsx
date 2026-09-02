'use client';

import { useEffect, useState } from 'react';

import { History } from 'lucide-react';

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
import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';

import { recordBackdatedLessonAction } from '../../lib/lesson-actions';
import { backdatedLessonScheduleSchema } from '../../lib/schemas';
import { LessonBackdatedScheduleFields } from './LessonBackdatedScheduleFields';
import { getDefaultLessonScheduleValues } from './lesson-schedule-defaults';

interface LessonBackdatedScheduleDialogProps {
    schoolSlug: string;
    options: LessonSchedulingOptions;
}

// Reuses the ordinary dialog's default-picking logic (first matching
// instructor/vehicle/student for the category) rather than re-deriving it;
// only `completionNote` is specific to a backdated entry, and `lessonDate`
// already defaults to `''` with no `lesson` argument.
const getDefaultBackdatedFormValues = (
    schoolSlug: string,
    options: LessonSchedulingOptions,
) => ({
    ...getDefaultLessonScheduleValues(schoolSlug, options),
    completionNote: '',
});

/**
 * "Wpisz jazdę, która się odbyła" (QA-WEB-010): the office/owner-only path to
 * a backdated register entry, separate from "Zaplanuj jazdę" so that dialog
 * never has to offer a past date to anyone (D5 in the design spec). Rendered
 * next to it wherever that button already lives, gated by the same
 * `canManageLessons`-derived condition (both need `schedulingOptions`).
 */
export const LessonBackdatedScheduleDialog = ({
    schoolSlug,
    options,
}: LessonBackdatedScheduleDialogProps) => {
    const [open, setOpen] = useState(false);
    const defaultFormValues = getDefaultBackdatedFormValues(
        schoolSlug,
        options,
    );

    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: recordBackdatedLessonAction,
            schema: backdatedLessonScheduleSchema,
            defaultFormValues,
        });

    useDialogFormReset({ form, open, values: defaultFormValues });

    useEffect(() => {
        applyFieldErrors(form, state.fieldErrors, {
            schoolSlug: 'schoolSlug',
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
            completionNote: 'completionNote',
        });
    }, [form, state.fieldErrors]);

    const closeDialogOnSuccess = useCloseDialogOnSuccess({ setOpen });

    useFormStateToast(state, {
        onSuccess: closeDialogOnSuccess,
    });

    const needsAvailability = state.needsAvailability === true;
    const confirmExtendAvailability = () => {
        form.setValue('extendAvailability', true);
        void handleSubmit();
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm" variant="outline" icon={History}>
                    Wpisz jazdę, która się odbyła
                </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Wpisz jazdę, która się odbyła</DialogTitle>
                    <DialogDescription>
                        Ta jazda już się odbyła. Zapiszemy ją od razu jako
                        zakończoną i oznaczymy w historii jako dodaną później.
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
                        <LessonBackdatedScheduleFields
                            form={form}
                            options={options}
                        >
                            {({ canSubmit }) => (
                                <>
                                    {needsAvailability && (
                                        <NoticeBox
                                            variant="warning"
                                            size="sm"
                                            title="Termin poza dostępnością instruktora"
                                            description="Ten termin wykracza poza dostępność instruktora. Dodać tu jednorazową dostępność i mimo to zapisać jazdę?"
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
                                                Dodaj dostępność i zapisz mimo
                                                to
                                            </Button>
                                        )}
                                        <Button
                                            type="submit"
                                            disabled={!canSubmit}
                                            loading={pending}
                                        >
                                            Zapisz jazdę
                                        </Button>
                                    </DialogFooter>
                                </>
                            )}
                        </LessonBackdatedScheduleFields>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};
