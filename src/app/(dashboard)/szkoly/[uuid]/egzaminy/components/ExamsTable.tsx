import { DateTime } from '@/components/time/DateTime';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    getCourseExamKindLabel,
    getCourseExamTypeLabel,
} from '@/lib/course-exams/constants';
import type { CourseExam } from '@/lib/course-exams/schemas';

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
            <div className="rounded-xl border border-dashed p-6 text-center">
                <h2 className="font-bold">Brak egzaminów</h2>
                <p className="text-muted-foreground mt-1 text-sm">
                    Po dodaniu egzaminu wewnętrznego lub terminu WORD pojawi się tutaj.
                </p>
            </div>
        );
    }

    return (
        <div className="overflow-hidden rounded-xl border">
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
                                <div className="font-bold">{exam.studentName}</div>
                                <div className="text-muted-foreground text-xs">
                                    Kat. {exam.category} · {exam.courseLabel || 'Kurs'}
                                </div>
                            </TableCell>
                            <TableCell>
                                {getCourseExamKindLabel(exam.examKind)} ·{' '}
                                {getCourseExamTypeLabel(exam.examType)}
                            </TableCell>
                            <TableCell>
                                {exam.scheduledAt ? (
                                    <DateTime date={exam.scheduledAt} format="datetime" />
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
                                <TableCell className="min-w-[48rem]">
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
        </div>
    );
};
