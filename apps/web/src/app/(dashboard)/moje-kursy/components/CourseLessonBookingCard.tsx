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

// Fallback shown when the course calendar could not be fetched (a transient
// error, or an edge-case permission/status change). A missing course-level
// instructor no longer lands here: the course calendar (StudentCourseCalendar)
// always renders and shows the learner's own scheduled lessons regardless of
// whether an instructor is assigned yet.
export const CourseLessonBookingCard = ({
    course,
}: CourseLessonBookingCardProps) => {
    if (course.status !== 'ACTIVE') return null;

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
                <div className="bg-muted/50 text-muted-foreground flex gap-3 rounded-md p-4 text-sm">
                    <Info
                        className="text-primary-text mt-0.5 size-4 shrink-0"
                        aria-hidden="true"
                    />
                    <p>
                        Nie udało się pobrać kalendarza jazd. Spróbuj ponownie
                        później albo skontaktuj się ze szkołą.
                    </p>
                </div>
            </CardContent>
        </Card>
    );
};
