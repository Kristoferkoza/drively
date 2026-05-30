'use client';

import { useTransition } from 'react';

import { EntityListContent } from '@/components/entity';
import { Pagination } from '@/components/pagination/Pagination';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { CourseExamListResponse } from '@/lib/course-exams/schemas';

import type { SchoolStudent } from '../../kursanci/lib/schemas';
import { ExamFilters } from './ExamFilters';
import { ExamForm } from './ExamForm';
import { ExamsTable } from './ExamsTable';

interface ExamsSectionProps {
    schoolUuid: string;
    exams: CourseExamListResponse;
    students: SchoolStudent[];
    canManageExams: boolean;
}

export const ExamsSection = ({
    schoolUuid,
    exams,
    students,
    canManageExams,
}: ExamsSectionProps) => {
    const [pending, startTransition] = useTransition();

    return (
        <div className="space-y-4" aria-busy={pending}>
            <ExamFilters startTransition={startTransition} />

            {canManageExams ? (
                <Card>
                    <CardHeader>
                        <CardTitle>Dodaj egzamin</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ExamForm schoolUuid={schoolUuid} students={students} />
                    </CardContent>
                </Card>
            ) : null}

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
