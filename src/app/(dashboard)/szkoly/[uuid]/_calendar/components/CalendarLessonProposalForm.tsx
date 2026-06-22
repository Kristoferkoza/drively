'use client';

import { useEffect, useMemo } from 'react';

import { Send } from 'lucide-react';

import {
    parseScheduleTimeToMinutes,
    type ScheduleCalendarEmptySlot,
} from '@/components/schedule-calendar';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import { applyFieldErrors } from '@/lib/forms/applyFieldErrors';
import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';

import { createLessonAction } from '../../lekcje/lib/actions';
import { lessonScheduleSchema } from '../../lekcje/lib/schemas';
import { LessonScheduleFields } from '../../lekcje/nadchodzace/components/LessonScheduleFields';
import { getDefaultLessonScheduleValues } from '../../lekcje/nadchodzace/components/lesson-schedule-defaults';

interface CalendarLessonProposalFormProps {
    schoolUuid: string;
    slot: ScheduleCalendarEmptySlot;
    options: LessonSchedulingOptions;
    selectedInstructorUuid?: string;
    onSuccess?: () => void;
}

const getSlotDurationMinutes = (slot: ScheduleCalendarEmptySlot): number => {
    const startMinutes = parseScheduleTimeToMinutes(slot.startTime);
    const endMinutes = parseScheduleTimeToMinutes(slot.endTime);

    return Math.max(30, endMinutes - startMinutes);
};

/**
 * Creates a proposed lesson from a clicked empty calendar cell.
 *
 * The existing lesson scheduling form already supports student confirmation.
 * This wrapper pre-fills date, instructor and time from the visual timeline, so
 * instructors can propose a concrete lesson without leaving the calendar.
 */
export const CalendarLessonProposalForm = ({
    schoolUuid,
    slot,
    options,
    selectedInstructorUuid,
    onSuccess,
}: CalendarLessonProposalFormProps) => {
    const defaultFormValues = useMemo(
        () => ({
            ...getDefaultLessonScheduleValues(
                schoolUuid,
                options,
                undefined,
                selectedInstructorUuid,
            ),
            lessonDate: slot.date,
            startTime: slot.startTime,
            durationMinutes: getSlotDurationMinutes(slot),
            requiresStudentConfirmation: true,
        }),
        [options, schoolUuid, selectedInstructorUuid, slot],
    );

    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: createLessonAction,
            schema: lessonScheduleSchema,
            defaultFormValues,
        });

    useEffect(() => {
        applyFieldErrors(form, state.fieldErrors, {
            schoolUuid: 'schoolUuid',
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

    useFormStateToast(state, { onSuccess });

    return (
        <Form {...form}>
            <form
                ref={formRef}
                onSubmit={handleSubmit}
                className="space-y-5"
                noValidate
            >
                <LessonScheduleFields
                    form={form}
                    schoolUuid={schoolUuid}
                    options={options}
                    forceStudentConfirmation
                    lockInstructor={Boolean(selectedInstructorUuid)}
                >
                    {({ canSubmit }) => (
                        <Button
                            type="submit"
                            disabled={pending || !canSubmit}
                            className="w-full sm:w-auto"
                        >
                            {pending ? (
                                <Spinner />
                            ) : (
                                <Send className="size-4" aria-hidden="true" />
                            )}
                            Wyślij propozycję
                        </Button>
                    )}
                </LessonScheduleFields>
            </form>
        </Form>
    );
};
