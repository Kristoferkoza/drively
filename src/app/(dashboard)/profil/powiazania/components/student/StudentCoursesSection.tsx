'use client';

import { EmptyState } from '@/components/EmptyState';

import type { StudentCourse } from '../../lib/schemas';
import { sortStudentCourses } from '../../lib/utils';
import { CourseCard } from './CourseCard';

interface StudentCoursesSectionProps {
    courses: StudentCourse[];
}

export const StudentCoursesSection = ({
    courses,
}: StudentCoursesSectionProps) => {
    const sorted = sortStudentCourses(courses);

    if (sorted.length === 0) {
        return (
            <EmptyState
                title="Brak kursów"
                description="Nie masz jeszcze przypisanych kursów."
                buttonText="Odśwież"
                onButtonClick={() => window.location.reload()}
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
