'use client';

import { CalendarClock, Info } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

interface StudentSlotRescheduleActionProps {
    courseUuid: string;
    lessonUuid: string;
    bookableSlotUuid: string;
    canReserve: boolean;
    formAction: (formData: FormData) => void;
    pending: boolean;
}

/**
 * The "Przełóż na ten termin" action in the bookable slot drawer.
 *
 * The student sends only the old lesson and new slot uuids; the backend
 * atomically cancels the old lesson and books the new slot (validating the
 * policy window, vehicle and hour limit), so the UI never chains two steps.
 *
 * The action state (useActionState + toast + clearing the reschedule param)
 * lives in StudentCourseCalendar: after a successful reschedule, revalidation
 * removes the slot from the calendar and the drawer unmounts, so a state
 * update held here would be lost along with the component.
 */
export const StudentSlotRescheduleAction = ({
    courseUuid,
    lessonUuid,
    bookableSlotUuid,
    canReserve,
    formAction,
    pending,
}: StudentSlotRescheduleActionProps) => {
    if (!canReserve) {
        return (
            <div className="bg-muted/50 text-muted-foreground flex gap-3 rounded-md p-3 text-sm">
                <Info
                    className="text-primary-text mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                />
                <p>
                    Ten slot jest dłuższy niż liczba godzin praktyki dostępna po
                    przełożeniu. Wybierz krótszy termin.
                </p>
            </div>
        );
    }

    return (
        <form action={formAction} className="w-full">
            <input type="hidden" name="courseUuid" value={courseUuid} />
            <input type="hidden" name="lessonUuid" value={lessonUuid} />
            <input
                type="hidden"
                name="bookableSlotUuid"
                value={bookableSlotUuid}
            />
            <Button type="submit" disabled={pending} className="w-full">
                {pending ? (
                    <Spinner />
                ) : (
                    <CalendarClock className="size-4" aria-hidden="true" />
                )}
                Przełóż na ten termin
            </Button>
        </form>
    );
};
