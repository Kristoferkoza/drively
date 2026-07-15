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
 * Akcja "Przełóż na ten termin" w drawerze slotu bookable.
 *
 * Kursant przekazuje tylko uuid starej jazdy i nowego slotu; backend
 * atomowo anuluje stara lekcje i rezerwuje nowy slot (walidujac okno
 * polityki, pojazd i limit godzin), wiec UI nie sklada zmiany z dwoch kroków.
 *
 * Stan akcji (useActionState + toast + czyszczenie parametru przelozenia)
 * zyje w StudentCourseCalendar: po udanym przelozeniu rewalidacja usuwa
 * slot z kalendarza i drawer sie odmontowuje, wiec update stanu trzymanego
 * tutaj przepadlby razem z komponentem.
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
