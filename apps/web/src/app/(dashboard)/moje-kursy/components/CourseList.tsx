import { Heading } from '@/components/Heading';

import { sortCoursesByStatus } from '@/lib/status/courses';

import { JoinRequestBlock } from '../../strona-glowna/components/JoinRequestBlock';
import type { PendingJoinRequest } from '../../szkoly/lib/schemas';
import type { MyCourse } from '../lib/schemas';
import { CourseCard } from './CourseCard';
import { NoCoursesEmptyState } from './NoCoursesEmptyState';

export const CourseList = ({
    courses,
    pendingJoinRequests,
}: {
    courses: MyCourse[];
    pendingJoinRequests: PendingJoinRequest[];
}) => {
    const sortedCourses = sortCoursesByStatus(courses);

    // Someone waiting on a school's answer has sent something; "no courses" would say they had not.
    if (sortedCourses.length === 0 && pendingJoinRequests.length > 0) {
        return <JoinRequestBlock requests={pendingJoinRequests} />;
    }

    if (sortedCourses.length === 0) {
        return <NoCoursesEmptyState />;
    }

    return (
        <section className="space-y-3">
            <div>
                <Heading level={2}>Twoje kursy</Heading>
                <p className="text-muted-foreground text-sm">
                    Śledź postęp teorii, praktyki i najbliższe lekcje. Płatność
                    kursu znajdziesz w jego szczegółach.
                </p>
            </div>

            <div className="space-y-3">
                {sortedCourses.map((course) => (
                    <CourseCard key={course.uuid} course={course} />
                ))}
            </div>
        </section>
    );
};
