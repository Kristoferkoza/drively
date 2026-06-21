'use client';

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
    DialogTrigger,
} from '@/components/ui/dialog';

import type { SchoolCalendarInstructor } from '../../lib/calendar-schemas';
import { BookableSlotsForm } from './BookableSlotsForm';

interface BookableSlotEmptyCellActionProps {
    schoolUuid: string;
    slot: ScheduleCalendarEmptySlot;
    selectedInstructorUuid?: string;
    instructors: SchoolCalendarInstructor[];
}

/**
 * Opens the bookable-slot form from an empty calendar hour cell.
 *
 * The generic schedule calendar only exposes the clicked date and hour range.
 * This domain component turns that empty visual cell into a concrete instructor
 * slot creation workflow without coupling the global calendar to school lessons.
 */
export const BookableSlotEmptyCellAction = ({
    schoolUuid,
    slot,
    selectedInstructorUuid,
    instructors,
}: BookableSlotEmptyCellActionProps) => (
    <Dialog>
        <DialogTrigger asChild>
            <ScheduleCalendarEmptySlotTrigger
                label={`Dodaj wpis ${slot.date}, ${slot.startTime}-${slot.endTime}`}
            />
        </DialogTrigger>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
                <DialogTitle>Dodaj wpis do kalendarza</DialogTitle>
                <DialogDescription>
                    Uzupełnij szczegóły slotu rezerwacyjnego dla wybranego
                    instruktora. Kursanci zobaczą tylko przygotowane przez Ciebie
                    bloki czasu.
                </DialogDescription>
            </DialogHeader>
            <BookableSlotsForm
                schoolUuid={schoolUuid}
                selectedDate={slot.date}
                selectedInstructorUuid={selectedInstructorUuid}
                instructors={instructors}
                defaultStartTime={slot.startTime}
                defaultEndTime={slot.endTime}
                submitLabel="Dodaj wpis"
                layout="dialog"
            />
        </DialogContent>
    </Dialog>
);
