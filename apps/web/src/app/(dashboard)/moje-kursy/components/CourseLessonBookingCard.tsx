import type { ReactNode } from 'react';

import { CalendarClock, Info } from 'lucide-react';

import { IconText } from '@/components/IconText';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import type { MyCourse } from '../lib/schemas';

interface CourseLessonBookingCardProps {
    course: MyCourse;
}

const BookingHint = ({ children }: { children: ReactNode }) => (
    <div className="bg-muted/50 text-muted-foreground flex gap-3 rounded-xl p-4 text-sm">
        <Info
            className="text-primary-text mt-0.5 size-4 shrink-0"
            aria-hidden="true"
        />
        <p>{children}</p>
    </div>
);

// Fallback wyswietlany, gdy kurs nie ma jeszcze kalendarza terminow (brak
// przypisanego instruktora albo przejsciowy blad pobierania). Wlasciwa
// rezerwacja odbywa sie w kalendarzu kursu (StudentCourseCalendar).
export const CourseLessonBookingCard = ({
    course,
}: CourseLessonBookingCardProps) => {
    if (course.status !== 'ACTIVE') return null;

    const instructorAssigned = Boolean(course.instructor.assigned);

    return (
        <Card>
            <CardHeader>
                <IconText icon={CalendarClock} iconTone="primary">
                    <CardTitle>Umów jazdę</CardTitle>
                </IconText>
                <CardDescription>
                    Terminy jazd wybierzesz w kalendarzu kursu, gdy tylko będą
                    dostępne.
                </CardDescription>
            </CardHeader>

            <CardContent>
                {!instructorAssigned ? (
                    <BookingHint>
                        Szkoła musi najpierw przypisać instruktora do kursu. Gdy
                        tylko to zrobi, zobaczysz tutaj wolne terminy jazd.
                    </BookingHint>
                ) : (
                    <BookingHint>
                        Nie udało się pobrać wolnych terminów. Spróbuj ponownie
                        później albo skontaktuj się ze szkołą.
                    </BookingHint>
                )}
            </CardContent>
        </Card>
    );
};
