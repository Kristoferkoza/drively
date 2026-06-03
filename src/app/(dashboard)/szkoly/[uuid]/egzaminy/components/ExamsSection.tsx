'use client';

import { useTransition } from 'react';

import { EntityListContent } from '@/components/entity';
import { Pagination } from '@/components/pagination/Pagination';

import type { LicenseCategory } from '@/lib/category';
import type { CourseExamListResponse } from '@/lib/course-exams/schemas';

import type { SchoolStudent } from '../../kursanci/lib/schemas';
import { ExamFilters } from './ExamFilters';
import { ExamsTable } from './ExamsTable';

interface ExamsSectionProps {
    schoolUuid: string;
    exams: CourseExamListResponse;
    students: SchoolStudent[];
    categories: LicenseCategory[];
    canManageExams: boolean;
}

export const ExamsSection = ({
    schoolUuid,
    exams,
    students,
    categories,
    canManageExams,
}: ExamsSectionProps) => {
    const [pending, startTransition] = useTransition();

    return (
        <div className="space-y-4" aria-busy={pending}>
            <ExamFilters
                startTransition={startTransition}
                categories={categories}
            />

            <EntityListContent pending={pending}>
                <ExamsTable
                    schoolUuid={schoolUuid}
                    exams={exams.items}
                    students={students}
                    canManageExams={canManageExams}
                />
                <Pagination
                    totalItems={exams.totalCount}
                    pending={pending}
                    startTransition={startTransition}
                />
            </EntityListContent>
        </div>
    );
};
