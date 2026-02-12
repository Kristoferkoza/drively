'use client';

import type { StudentCourse } from '../lib/schemas';
import { SectionHeader } from './SectionHeader';
import { StudentCourseCard } from './StudentCourseCard';

interface StudentCoursesSectionProps {
    courses: StudentCourse[];
}

export const StudentCoursesSection = ({
    courses,
}: StudentCoursesSectionProps) => {
    const hasCourses = courses.length > 0;

    return (
        <div className="space-y-3">
            <SectionHeader
                title="Kursy"
                description="Informacje o Twoich szkoleniach (postęp, szkoła, instruktor)"
            />

            {hasCourses ? (
                <div className="space-y-3">
                    {courses.map((course) => (
                        <StudentCourseCard key={course.uuid} course={course} />
                    ))}
                </div>
            ) : (
                <div className="bg-card rounded-lg border p-4 text-sm">
                    <p className="text-muted-foreground">
                        Brak przypisanych kursów.
                    </p>
                </div>
            )}
        </div>
    );
};
