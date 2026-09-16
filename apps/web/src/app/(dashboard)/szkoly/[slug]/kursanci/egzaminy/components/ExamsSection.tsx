'use client';

import { useTransition } from 'react';

import { EntityListContent } from '@/components/entity';
import { Pagination } from '@/components/pagination/Pagination';

import type { LicenseCategory } from '@/lib/category';
import type {
    CourseExamExaminerOption,
    CourseExamListResponse,
    CourseExamStudentOption,
} from '@/lib/course-exams/schemas';

import { ExamFilters } from './ExamFilters';
import { ExamsTable } from './ExamsTable';

interface ExamsSectionProps {
    schoolSlug: string;
    exams: CourseExamListResponse;
    students: CourseExamStudentOption[];
    examinerOptions: CourseExamExaminerOption[];
    categories: LicenseCategory[];
    canManageExams: boolean;
    /** Whether a filter narrowed this list, so the empty state blames the right thing. */
    filtered: boolean;
}

export const ExamsSection = ({
    schoolSlug,
    exams,
    students,
    examinerOptions,
    categories,
    canManageExams,
    filtered,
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
                    filtered={filtered}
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
