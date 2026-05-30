'use client';

import { SearchIcon } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';

import type { StudentCourse } from '../../lib/schemas';
import { sortStudentCourses } from '../../lib/utils';
import { CourseCard } from './CourseCard';

export const StudentCoursesSection = ({
    courses,
}: {
    courses: StudentCourse[];
}) => {
    const sorted = sortStudentCourses(courses);

    if (sorted.length === 0) {
        return (
            <EmptyState
                title="Brak kursów"
                description="Nie masz jeszcze przypisanych kursów."
                buttonText="Szukaj kursu"
                buttonIcon={SearchIcon}
                buttonHref="/wyszukiwarka/wybierz-kategorie"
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
