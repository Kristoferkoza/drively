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

import { useCloseDialogOnSuccess } from '@/hooks/use-close-dialog-on-success';
import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';

import type {
    SchoolCalendarEvent,
    SchoolCalendarInstructor,
} from '../../lib/schemas/calendar';
import { BookableSlotsForm } from './BookableSlotsForm';
import { CalendarLessonProposalForm } from './CalendarLessonProposalForm';
import {
    getLessonSchedulingOptionsForCalendarInstructor,
    hasCalendarLessonProposalOptions,
} from './calendar-instructor-context';

interface BookableSlotEmptyCellActionProps {
    schoolSlug: string;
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

/** Turns the calendar's date and time range into a school workflow: a bookable slot or a proposal. */
export const BookableSlotEmptyCellAction = ({
    schoolSlug,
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
                        {canManageBookableSlots && (
                            <TabsTrigger value="slot">
                                Slot rezerwacyjny
                            </TabsTrigger>
                        )}
                        {canProposeLesson && (
                            <TabsTrigger value="lesson">
                                Propozycja lekcji
                            </TabsTrigger>
                        )}
                    </TabsList>

                    {canManageBookableSlots && (
                        <TabsContent value="slot" className="mt-0">
                            <BookableSlotsForm
                                schoolSlug={schoolSlug}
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
                    )}

                    {canProposeLesson && calendarLessonSchedulingOptions && (
                        <TabsContent value="lesson" className="mt-0">
                            <CalendarLessonProposalForm
                                schoolSlug={schoolSlug}
                                slot={slot}
                                selectedInstructorUuid={selectedInstructorUuid}
                                options={calendarLessonSchedulingOptions}
                                onSuccess={closeDialogOnSuccess}
                            />
                        </TabsContent>
                    )}
                </Tabs>
            </DialogContent>
        </Dialog>
    );
};
