'use client';

import type { Course } from '../lib/schemas';
import { CourseRow } from './CourseRow';

interface CourseListProps {
    groupId: string;
    headerLabel: string;
    courses: Course[];
    selectedCourseUuid: string | null;
    onSelectCourse: (uuid: string) => void;
}

export const CourseList = ({
    groupId,
    headerLabel,
    courses,
    selectedCourseUuid,
    onSelectCourse,
}: CourseListProps) => (
    <section className="space-y-3" aria-labelledby={groupId}>
        <p id={groupId} className="text-muted-foreground text-sm">
            {headerLabel}
        </p>

        {courses.length === 0 ? (
            <p className="text-muted-foreground py-4 text-center text-sm">
                Brak kursów w wybranej kategorii
            </p>
        ) : (
            <div className="space-y-2">
                {courses.map((course) => (
                    <CourseRow
                        key={course.uuid}
                        course={course}
                        isSelected={selectedCourseUuid === course.uuid}
                        onSelect={() => onSelectCourse(course.uuid)}
                    />
                ))}
            </div>
        )}
    </section>
);
