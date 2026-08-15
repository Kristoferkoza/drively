import { ClipboardCheck } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { StaticTable } from '@/components/static-table';
import { ExamStatusBadge } from '@/components/status';
import { Card, CardContent } from '@/components/ui/card';

import type { CourseExam } from '@/lib/course-exams/schemas';

import type { SchoolStudent } from '../../lib/schemas';
import { ExamDialog } from './ExamDialog';
import {
    ExamKindAndType,
    ExamResult,
    ExamTerm,
    canEditExam,
    getExamColumns,
} from './columns';

interface ExamsTableProps {
    schoolSlug: string;
    exams: CourseExam[];
    students: SchoolStudent[];
    canManageExams: boolean;
}

const ExamsMobileCards = ({
    schoolSlug,
    exams,
    students,
    canManageExams,
}: ExamsTableProps) => (
    <div className="space-y-3 md:hidden">
        {exams.map((exam) => (
            <Card key={exam.uuid}>
                <CardContent className="space-y-4 p-4">
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                            <h2 className="truncate font-bold">
                                {exam.studentName}
                            </h2>
                            <p className="text-muted-foreground text-xs">
                                Kat. {exam.category} ·{' '}
                                {exam.courseLabel || 'Kurs'}
                            </p>
                        </div>
                        <ExamStatusBadge status={exam.status} />
                    </div>

                    <dl className="grid gap-3 text-sm">
                        <div className="grid gap-1">
                            <dt className="text-muted-foreground text-xs">
                                Egzamin
                            </dt>
                            <dd>
                                <ExamKindAndType exam={exam} />
                            </dd>
                        </div>
                        <div className="grid gap-1">
                            <dt className="text-muted-foreground text-xs">
                                Termin
                            </dt>
                            <dd>
                                <ExamTerm exam={exam} />
                            </dd>
                        </div>
                        <div className="grid gap-1">
                            <dt className="text-muted-foreground text-xs">
                                Wynik
                            </dt>
                            <dd>
                                <ExamResult exam={exam} />
                            </dd>
                        </div>
                    </dl>

                    {canManageExams && canEditExam(exam) && (
                        <div className="flex justify-end">
                            <ExamDialog
                                schoolSlug={schoolSlug}
                                students={students}
                                exam={exam}
                            />
                        </div>
                    )}
                </CardContent>
            </Card>
        ))}
    </div>
);

export const ExamsTable = ({
    schoolSlug,
    exams,
    students,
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
        <>
            <ExamsMobileCards
                schoolSlug={schoolSlug}
                exams={exams}
                students={students}
                canManageExams={canManageExams}
            />

            <div className="hidden md:block">
                <StaticTable
                    data={exams}
                    columns={getExamColumns({
                        schoolSlug,
                        students,
                        canManageExams,
                    })}
                    getRowKey={(exam) => exam.uuid}
                />
            </div>
        </>
    );
};
