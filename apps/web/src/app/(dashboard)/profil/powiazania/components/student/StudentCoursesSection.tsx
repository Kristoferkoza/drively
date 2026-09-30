'use client';

import { SearchIcon } from 'lucide-react';

import { EmptyState, EmptyStateAction } from '@/components/EmptyState';

import { NO_COURSES_DESCRIPTION } from '@/app/(dashboard)/moje-kursy/lib/empty-states';
import { isModuleEnabled } from '@/lib/feature-flags';
import { searchRoutes } from '@/lib/routes';
import { sortCoursesByStatus } from '@/lib/status/courses';

import type { StudentCourse } from '../../lib/schemas';
import { CourseCard } from './CourseCard';

export const StudentCoursesSection = ({
    courses,
}: {
    courses: StudentCourse[];
}) => {
    const sorted = sortCoursesByStatus(courses);

    if (sorted.length === 0) {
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
                            Szukaj kursu
                        </EmptyStateAction>
                    ) : undefined
                }
            />
        );
    }

    return (
        <div className="space-y-3">
            {sorted.map((course) => (
                <CourseCard key={course.uuid} course={course} />
            ))}
        </div>
    );
};
