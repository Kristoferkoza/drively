'use client';

import { NoCoursesEmptyState } from '@/app/(dashboard)/moje-kursy/components/NoCoursesEmptyState';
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
        return <NoCoursesEmptyState />;
    }

    return (
        <div className="space-y-3">
            {sorted.map((course) => (
                <CourseCard key={course.uuid} course={course} />
            ))}
        </div>
    );
};
