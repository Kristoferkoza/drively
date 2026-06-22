'use client';

import { useState, type SyntheticEvent } from 'react';

import {
    ScheduleCalendarEmptySlotTrigger,
    type ScheduleCalendarEmptySlot,
} from '@/components/schedule-calendar';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { useCloseDialogOnSuccess } from '@/hooks/useCloseDialogOnSuccess';
import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';

import type {
    SchoolCalendarEvent,
    SchoolCalendarInstructor,
} from '../../lib/calendar-schemas';
import { BookableSlotsForm } from './BookableSlotsForm';
import { CalendarLessonProposalForm } from './CalendarLessonProposalForm';
import {
    getLessonSchedulingOptionsForCalendarInstructor,
    hasCalendarLessonProposalOptions,
} from './calendar-instructor-context';

interface BookableSlotEmptyCellActionProps {
    schoolUuid: string;
    slot: ScheduleCalendarEmptySlot;
    selectedInstructorUuid?: string;
    instructors: SchoolCalendarInstructor[];
    calendarEvents?: readonly SchoolCalendarEvent[];
    calendarInstructorUuid?: string;
    canManageBookableSlots: boolean;
    lessonSchedulingOptions?: LessonSchedulingOptions | null;
}

const stopTimelineEventPropagation = (event: SyntheticEvent) => {
    event.stopPropagation();
};

/**
 * Opens the calendar creation dialog from an empty hour cell.
 *
 * The global schedule calendar only exposes a date and a time range. This
 * domain component turns that context into school workflows: creating a
 * bookable student slot or proposing a concrete lesson to one learner.
 */
export const BookableSlotEmptyCellAction = ({
    schoolUuid,
    slot,
    selectedInstructorUuid,
    instructors,
    calendarEvents,
    calendarInstructorUuid,
    canManageBookableSlots,
    lessonSchedulingOptions,
}: BookableSlotEmptyCellActionProps) => {
    const [isOpen, setIsOpen] = useState(false);
    const calendarLessonSchedulingOptions =
        getLessonSchedulingOptionsForCalendarInstructor(
            lessonSchedulingOptions,
            selectedInstructorUuid,
        );
    const canProposeLesson = hasCalendarLessonProposalOptions(
        calendarLessonSchedulingOptions,
    );
    const defaultTab = canManageBookableSlots ? 'slot' : 'lesson';
    const closeDialogOnSuccess = useCloseDialogOnSuccess({
        setOpen: setIsOpen,
    });

    if (!canManageBookableSlots && !canProposeLesson) return null;

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <ScheduleCalendarEmptySlotTrigger
                label={`Dodaj wpis ${slot.date}, ${slot.startTime}-${slot.endTime}`}
                onPointerDown={stopTimelineEventPropagation}
                onClick={(event) => {
                    stopTimelineEventPropagation(event);
                    setIsOpen(true);
                }}
            />
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Dodaj wpis do kalendarza</DialogTitle>
                    <DialogDescription>
                        Wybierz, czy chcesz wystawić kursantom slot do
                        rezerwacji, czy wysłać konkretnemu kursantowi propozycję
                        lekcji w tym terminie.
                    </DialogDescription>
                </DialogHeader>

                <Tabs defaultValue={defaultTab} className="gap-4">
                    <TabsList>
                        {canManageBookableSlots ? (
                            <TabsTrigger value="slot">
                                Slot rezerwacyjny
                            </TabsTrigger>
                        ) : null}
                        {canProposeLesson ? (
                            <TabsTrigger value="lesson">
                                Propozycja lekcji
                            </TabsTrigger>
                        ) : null}
                    </TabsList>

                    {canManageBookableSlots ? (
                        <TabsContent value="slot" className="mt-0">
                            <BookableSlotsForm
                                schoolUuid={schoolUuid}
                                selectedDate={slot.date}
                                selectedInstructorUuid={selectedInstructorUuid}
                                instructors={instructors}
                                calendarEvents={calendarEvents}
                                calendarInstructorUuid={calendarInstructorUuid}
                                defaultStartTime={slot.startTime}
                                defaultEndTime={slot.endTime}
                                onSuccess={closeDialogOnSuccess}
                            />
                        </TabsContent>
                    ) : null}

                    {canProposeLesson && calendarLessonSchedulingOptions ? (
                        <TabsContent value="lesson" className="mt-0">
                            <CalendarLessonProposalForm
                                schoolUuid={schoolUuid}
                                slot={slot}
                                selectedInstructorUuid={selectedInstructorUuid}
                                options={calendarLessonSchedulingOptions}
                                onSuccess={closeDialogOnSuccess}
                            />
                        </TabsContent>
                    ) : null}
                </Tabs>
            </DialogContent>
        </Dialog>
    );
};
