import { ClipboardCheck } from 'lucide-react';

import { EntityListEmptyState, EntityTable } from '@/components/entity';
import { DateTime } from '@/components/time/DateTime';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';

import type { CourseExam } from '@/lib/course-exams/schemas';
import {
    getCourseExamKindLabel,
    getCourseExamTypeLabel,
} from '@/lib/status/exams';

import type { SchoolStudent } from '../../kursanci/lib/schemas';
import { ExamForm } from './ExamForm';
import { ExamStatusBadge } from './ExamStatusBadge';

interface ExamsTableProps {
    schoolUuid: string;
    exams: CourseExam[];
    students: SchoolStudent[];
    canManageExams: boolean;
}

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
                description="Po dodaniu egzaminu wewnętrznego lub terminu WORD pojawi się tutaj."
            />
        );
    }

    return (
        <EntityTable>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Kursant</TableHead>
                        <TableHead>Egzamin</TableHead>
                        <TableHead>Termin</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Wynik</TableHead>
                        {canManageExams ? <TableHead>Edycja</TableHead> : null}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {exams.map((exam) => (
                        <TableRow key={exam.uuid}>
                            <TableCell>
                                <div className="font-bold">
                                    {exam.studentName}
                                </div>
                                <div className="text-muted-foreground text-xs">
                                    Kat. {exam.category} ·{' '}
                                    {exam.courseLabel || 'Kurs'}
                                </div>
                            </TableCell>
                            <TableCell>
                                {getCourseExamKindLabel(exam.examKind)} ·{' '}
                                {getCourseExamTypeLabel(exam.examType)}
                            </TableCell>
                            <TableCell>
                                {exam.scheduledAt ? (
                                    <DateTime
                                        date={exam.scheduledAt}
                                        format="datetime"
                                    />
                                ) : (
                                    'Bez terminu'
                                )}
                            </TableCell>
                            <TableCell>
                                <ExamStatusBadge status={exam.status} />
                            </TableCell>
                            <TableCell>
                                <div className="text-sm">
                                    {exam.theoryPoints !== null
                                        ? `${exam.theoryPoints}/74 pkt`
                                        : exam.practicePassed === true
                                          ? 'Praktyka zdana'
                                          : exam.practicePassed === false
                                            ? 'Praktyka niezdana'
                                            : '—'}
                                </div>
                                {exam.resultNote ? (
                                    <div className="text-muted-foreground max-w-64 text-xs">
                                        {exam.resultNote}
                                    </div>
                                ) : null}
                            </TableCell>
                            {canManageExams ? (
                                <TableCell className="min-w-3xl">
                                    <ExamForm
                                        schoolUuid={schoolUuid}
                                        students={students}
                                        exam={exam}
                                    />
                                </TableCell>
                            ) : null}
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </EntityTable>
    );
};
