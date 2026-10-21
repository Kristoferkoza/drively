import type { Metadata } from 'next';
import Link from 'next/link';

import { DashboardHeader } from '@/components/DashboardHeader';
import { EmptyState, EmptyStateAction } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';

import { BRAND_NAME } from '@/lib/brand';
import { myCourseRoutes } from '@/lib/routes';

import { getPendingJoinRequests } from '../szkoly/lib/api';
import { CourseList } from './components/CourseList';
import { NextLessonBanner } from './components/NextLessonBanner';
import { getMyCourses } from './lib/api/courses';
import { getNoLessonEmptyState } from './lib/empty-states';
import {
    getNextLessonBanner,
    hasActiveCourse,
    toLessonDateTime,
} from './lib/utils';

export const metadata: Metadata = {
    title: 'Moje kursy',
    description: `Zobacz listę swoich kursów w aplikacji ${BRAND_NAME}.`,
};

const MyCoursesPage = async () => {
    const [courses, pendingJoinRequests] = await Promise.all([
        getMyCourses(),
        getPendingJoinRequests(),
    ]);
    const banner = getNextLessonBanner(courses);
    const nextLesson = banner?.lesson ?? null;
    const noLesson = getNoLessonEmptyState(courses);

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Moje kursy"
                description="Umawiaj jazdy i sprawdzaj postępy w kursie"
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
                    topic={nextLesson.topicLabel}
                    startDatetime={toLessonDateTime(
                        nextLesson,
                        nextLesson.startTime,
                    )}
                    endDatetime={toLessonDateTime(
                        nextLesson,
                        nextLesson.endTime,
                    )}
                    instructorFullName={nextLesson.instructorName}
                    status={nextLesson.status}
                    awaitingEntry={banner?.awaitingEntry ?? false}
                />
            ) : hasActiveCourse(courses) ? (
                <EmptyState
                    title="Brak zaplanowanych jazd"
                    description={noLesson.description}
                    action={
                        noLesson.action && (
                            <EmptyStateAction href={noLesson.action.href}>
                                {noLesson.action.label}
                            </EmptyStateAction>
                        )
                    }
                />
            ) : null}

            <CourseList
                courses={courses}
                pendingJoinRequests={pendingJoinRequests}
            />
        </div>
    );
};

export default MyCoursesPage;
