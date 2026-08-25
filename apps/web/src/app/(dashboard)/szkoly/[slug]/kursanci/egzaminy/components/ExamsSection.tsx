'use client';

import { useTransition } from 'react';

import { EntityListContent } from '@/components/entity';
import { Pagination } from '@/components/pagination/Pagination';

import type { LicenseCategory } from '@/lib/category';
import type {
    CourseExamExaminerOption,
    CourseExamListResponse,
} from '@/lib/course-exams/schemas';

import type { SchoolStudent } from '../../lib/schemas';
import { ExamFilters } from './ExamFilters';
import { ExamsTable } from './ExamsTable';

interface ExamsSectionProps {
    schoolSlug: string;
    exams: CourseExamListResponse;
    students: SchoolStudent[];
    examinerOptions: CourseExamExaminerOption[];
    categories: LicenseCategory[];
    canManageExams: boolean;
}

export const ExamsSection = ({
    schoolSlug,
    exams,
    students,
    examinerOptions,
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
                    schoolSlug={schoolSlug}
                    exams={exams.items}
                    students={students}
                    examinerOptions={examinerOptions}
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
