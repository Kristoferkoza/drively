import { ClipboardCheck } from 'lucide-react';

import { EntityListEmptyState } from '@/components/entity';
import { StaticTable } from '@/components/static-table';
import { Card, CardContent } from '@/components/ui/card';

import type { CourseExam } from '@/lib/course-exams/schemas';

import type { SchoolStudent } from '../../kursanci/lib/schemas';
import { ExamDialog } from './ExamDialog';
import { ExamStatusBadge } from './ExamStatusBadge';
import {
    canEditExam,
    ExamKindAndType,
    ExamResult,
    ExamTerm,
    getExamColumns,
} from './columns';

interface ExamsTableProps {
    schoolUuid: string;
    exams: CourseExam[];
    students: SchoolStudent[];
    canManageExams: boolean;
}

const ExamsMobileCards = ({
    schoolUuid,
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

                    {canManageExams && canEditExam(exam) ? (
                        <div className="flex justify-end">
                            <ExamDialog
                                schoolUuid={schoolUuid}
                                students={students}
                                exam={exam}
                            />
                        </div>
                    ) : null}
                </CardContent>
            </Card>
        ))}
    </div>
);

export const ExamsTable = ({
    schoolUuid,
    exams,
    students,
    canManageExams,
}: ExamsTableProps) => {
    if (exams.length === 0) {
        return (
            <EntityListEmptyState
                icon={ClipboardCheck}
                title="Brak egzaminów"
                description="Po dodaniu egzaminu wewnętrznego pojawi się tutaj. Terminy WORD będą widoczne, gdy zostaną zapisane poza panelem szkoły."
            />
        );
    }

    return (
        <>
            <ExamsMobileCards
                schoolUuid={schoolUuid}
                exams={exams}
                students={students}
                canManageExams={canManageExams}
            />

            <div className="hidden md:block">
                <StaticTable
                    data={exams}
                    columns={getExamColumns({
                        schoolUuid,
                        students,
                        canManageExams,
                    })}
                    getRowKey={(exam) => exam.uuid}
                />
            </div>
        </>
    );
};
