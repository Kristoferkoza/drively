import { SearchIcon } from 'lucide-react';

import { EmptyState, EmptyStateAction } from '@/components/EmptyState';
import { Heading } from '@/components/Heading';

import { isModuleEnabled } from '@/lib/feature-flags';
import { searchRoutes } from '@/lib/routes';
import { sortCoursesByStatus } from '@/lib/status/courses';

import { JoinRequestBlock } from '../../strona-glowna/components/JoinRequestBlock';
import type { PendingJoinRequest } from '../../szkoly/lib/schemas';
import { NO_COURSES_DESCRIPTION } from '../lib/empty-states';
import type { MyCourse } from '../lib/schemas';
import { CourseCard } from './CourseCard';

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
        return (
            <EmptyState
                title="Brak kursów"
                description={NO_COURSES_DESCRIPTION}
                action={
                    isModuleEnabled('marketplace') ? (
                        <EmptyStateAction
                            href={searchRoutes.categoryPicker.format()}
                            icon={SearchIcon}
                        >
                            Znajdź kurs
                        </EmptyStateAction>
                    ) : undefined
                }
            />
        );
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
