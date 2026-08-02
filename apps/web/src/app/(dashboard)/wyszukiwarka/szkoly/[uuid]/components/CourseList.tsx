'use client';

import { BookOpen } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';

import type { Course } from '../lib/schemas';
import { CourseRow } from './CourseRow';

interface CourseListProps {
    groupId: string;
    headerLabel: string;
    courses: Course[];
    schoolUuid: string;
    selectedCourseUuid: string | null;
    onSelectCourse: (uuid: string) => void;
}

export const CourseList = ({
    groupId,
    headerLabel,
    courses,
    schoolUuid,
    selectedCourseUuid,
    onSelectCourse,
}: CourseListProps) => (
    <section className="space-y-3" aria-labelledby={groupId}>
        <p id={groupId} className="text-muted-foreground text-sm">
            {headerLabel}
        </p>

        {courses.length === 0 ? (
            <EmptyState
                icon={BookOpen}
                title="Brak kursów"
                description="Nie ma kursów w wybranej kategorii."
                variant="inline"
            />
        ) : (
            <div className="space-y-2">
                {courses.map((course) => (
                    <CourseRow
                        key={course.uuid}
                        course={course}
                        schoolUuid={schoolUuid}
                        isSelected={selectedCourseUuid === course.uuid}
                        onSelect={() => onSelectCourse(course.uuid)}
                    />
                ))}
            </div>
        )}
    </section>
);
