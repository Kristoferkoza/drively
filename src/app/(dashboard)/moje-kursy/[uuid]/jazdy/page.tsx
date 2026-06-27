import { notFound } from 'next/navigation';

import { CalendarOff } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Card, CardContent } from '@/components/ui/card';

import { CourseLessonBookingCard } from '../../components/CourseLessonBookingCard';
import { reserveMyCourseLessonAction } from '../../lib/actions';
import { getMyCourse, getMyCourseAvailableLessonSlots } from '../../lib/api';

const LESSON_DURATION_OPTIONS = [60, 90, 120] as const;
const DEFAULT_LESSON_DURATION = 90;

const getLessonDurationMinutes = (value: string | undefined): number => {
    const parsed = Number(value);
    return LESSON_DURATION_OPTIONS.some((option) => option === parsed)
        ? parsed
        : DEFAULT_LESSON_DURATION;
};

export default async function MyCourseBookingPage({
    params,
    searchParams,
}: {
    params: Promise<{ uuid: string }>;
    searchParams?: Promise<{ czas?: string }>;
}) {
    const { uuid } = await params;
    const resolvedSearchParams = searchParams ? await searchParams : {};
    const durationMinutes = getLessonDurationMinutes(resolvedSearchParams.czas);

    const [course, availableLessonSlots] = await Promise.all([
        getMyCourse(uuid),
        getMyCourseAvailableLessonSlots(uuid, { durationMinutes }),
    ]);
    if (!course) notFound();

    if (course.status !== 'ACTIVE') {
        return (
            <Card>
                <CardContent className="p-6">
                    <EmptyState
                        icon={CalendarOff}
                        title="Rezerwacja niedostępna"
                        description="Umawianie jazd jest możliwe tylko dla aktywnego kursu."
                        variant="inline"
                    />
                </CardContent>
            </Card>
        );
    }

    return (
        <CourseLessonBookingCard
            course={course}
            slots={availableLessonSlots}
            selectedDurationMinutes={durationMinutes}
            reserveAction={reserveMyCourseLessonAction}
        />
    );
}
