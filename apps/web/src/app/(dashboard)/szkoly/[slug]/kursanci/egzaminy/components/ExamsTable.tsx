import { ClipboardCheck } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { StaticTable } from '@/components/static-table';

import type {
    CourseExam,
    CourseExamExaminerOption,
} from '@/lib/course-exams/schemas';

import type { SchoolStudent } from '../../lib/schemas';
import { getExamColumns } from './columns';

interface ExamsTableProps {
    schoolSlug: string;
    exams: CourseExam[];
    students: SchoolStudent[];
    examinerOptions: CourseExamExaminerOption[];
    canManageExams: boolean;
}

export const ExamsTable = ({
    schoolSlug,
    exams,
    students,
    examinerOptions,
    canManageExams,
}: ExamsTableProps) => {
    if (exams.length === 0) {
        return (
            <EmptyState
                variant="card"
                icon={ClipboardCheck}
                title="Brak egzaminów"
                description="Po dodaniu egzaminu wewnętrznego pojawi się tutaj. Terminy WORD będą widoczne, gdy zostaną zapisane poza panelem szkoły."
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
