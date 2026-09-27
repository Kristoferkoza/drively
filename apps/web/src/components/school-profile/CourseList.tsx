'use client';

import { BookOpen } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import type { Course } from '@/components/school-profile/schemas';
import type { SchoolSearchCapabilities } from '@/components/school-search/capabilities';

import type { LicenseCategoryCode } from '@/lib/category';

import { CourseRow } from './CourseRow';

interface CourseListProps {
    groupId: string;
    capabilities: SchoolSearchCapabilities;
    headerLabel: string;
    courses: Course[];
    selectedCategory: LicenseCategoryCode | null;
    schoolUuid: string;
    selectedCourseUuid: string | null;
    onSelectCourse: (uuid: string) => void;
}

export const CourseList = ({
    groupId,
    capabilities,
    headerLabel,
    courses,
    selectedCategory,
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
                description={
                    selectedCategory
                        ? `Szkoła nie ma teraz kursu kategorii ${selectedCategory} przyjmującego zapisy. Pojawi się tutaj, gdy szkoła go opublikuje.`
                        : 'Szkoła nie ma jeszcze kursów przyjmujących zapisy. Pojawią się tutaj, gdy je opublikuje.'
                }
                variant="inline"
            />
        ) : (
            <div className="space-y-2">
                {courses.map((course) => (
                    <CourseRow
                        key={course.uuid}
                        course={course}
                        capabilities={capabilities}
                        schoolUuid={schoolUuid}
                        isSelected={selectedCourseUuid === course.uuid}
                        onSelect={() => onSelectCourse(course.uuid)}
                    />
                ))}
            </div>
        )}
    </section>
);
