'use client';

import { CalendarClock, Info } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface StudentSlotRescheduleActionProps {
    courseUuid: string;
    lessonUuid: string;
    bookableSlotUuid: string;
    canReserve: boolean;
    formAction: (formData: FormData) => void;
    pending: boolean;
}

// The student sends only the old lesson and the new slot uuid; the backend
// atomically cancels one and books the other, validating the policy window,
// the vehicle and the hour limit, so the UI never chains two steps. The action
// state lives in StudentCourseCalendar, because revalidation unmounts this
// component along with anything it was holding.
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
                    Ten termin jest dłuższy niż liczba godzin praktyki dostępna
                    po przełożeniu. Wybierz krótszy.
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
            <Button
                type="submit"
                icon={CalendarClock}
                loading={pending}
                className="w-full"
            >
                Przełóż na ten termin
            </Button>
        </form>
    );
};
