import { ClipboardCheck } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { StaticTable } from '@/components/static-table';

import type {
    CourseExam,
    CourseExamExaminerOption,
    CourseExamStudentOption,
} from '@/lib/course-exams/schemas';

import { getExamColumns } from './columns';

interface ExamsTableProps {
    schoolSlug: string;
    exams: CourseExam[];
    students: CourseExamStudentOption[];
    examinerOptions: CourseExamExaminerOption[];
    canManageExams: boolean;
    /** Whether a filter narrowed this list, so the empty state blames the right thing. */
    filtered: boolean;
}

export const ExamsTable = ({
    schoolSlug,
    exams,
    students,
    examinerOptions,
    canManageExams,
    filtered,
}: ExamsTableProps) => {
    if (exams.length === 0) {
        return (
            <EmptyState
                variant="card"
                icon={ClipboardCheck}
                title={
                    filtered
                        ? 'Brak egzaminów dla wybranych filtrów'
                        : 'Brak egzaminów'
                }
                description={
                    filtered
                        ? 'Zmień wyszukiwanie, zakres dat albo pozostałe zawężenia, aby zobaczyć inne egzaminy.'
                        : 'Po dodaniu egzaminu wewnętrznego pojawi się tutaj. Terminy WORD będą widoczne, gdy zostaną zapisane poza panelem szkoły.'
                }
            />
        );
    }

    return (
        <StaticTable
            data={exams}
            columns={getExamColumns({
                schoolSlug,
                students,
                examinerOptions,
                canManageExams,
            })}
            getRowKey={(exam) => exam.uuid}
        />
    );
};
