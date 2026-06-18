import type { Metadata } from 'next';
import Link from 'next/link';

import { ClipboardList } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { EmptyState, EmptyStateAction } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';

import { myCourseRoutes } from '@/lib/routes';

import { CourseList } from './components/CourseList';
import { NextLessonBanner } from './components/NextLessonBanner';
import { getMyCourses } from './lib/api';
import { findNearestLessonCourse, toLessonDateTime } from './lib/utils';

export const metadata: Metadata = {
    title: 'Moje kursy',
    description: 'Zobacz listę swoich kursów w aplikacji Drively.',
};

export default async function MyCoursesPage() {
    const courses = await getMyCourses();
    const nearestLessonCourse = findNearestLessonCourse(courses);
    const nextLesson = nearestLessonCourse?.nextLesson ?? null;

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={ClipboardList}
                title="Moje kursy"
                description="Zarządzaj swoimi jazdami i śledź postępy"
            >
                <div className="flex flex-col gap-2 sm:flex-row">
                    <Button variant="outline" asChild>
                        <Link href={myCourseRoutes.serviceOrders.format()}>
                            Moje usługi
                        </Link>
                    </Button>
                    <Button variant="outline" asChild>
                        <Link
                            href={myCourseRoutes.drivingHourBalances.format()}
                        >
                            Jazdy doszkalające
                        </Link>
                    </Button>
                </div>
            </DashboardHeader>

            {nextLesson ? (
                <NextLessonBanner
                    topic={`Jazda praktyczna kat. ${nextLesson.category}`}
                    startDatetime={toLessonDateTime(
                        nextLesson,
                        nextLesson.startTime,
                    )}
                    endDatetime={toLessonDateTime(
                        nextLesson,
                        nextLesson.endTime,
                    )}
                    instructorFullName={nextLesson.instructorName}
                />
            ) : courses.length > 0 ? (
                <EmptyState
                    title="Brak zaplanowanych jazd"
                    description="Masz aktywny kurs, ale nie masz jeszcze zaplanowanej najbliższej jazdy."
                    action={
                        <EmptyStateAction href={myCourseRoutes.list.format()}>
                            Zobacz kursy
                        </EmptyStateAction>
                    }
                />
            ) : null}

            <CourseList courses={courses} />
        </div>
    );
}
