import { ClipboardCheck } from 'lucide-react';

import { EntityListEmptyState, EntityTable } from '@/components/entity';
import { DateTime } from '@/components/time/DateTime';
import { Card, CardContent } from '@/components/ui/card';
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
import { ExamDialog } from './ExamDialog';
import { ExamStatusBadge } from './ExamStatusBadge';

interface ExamsTableProps {
    schoolUuid: string;
    exams: CourseExam[];
    students: SchoolStudent[];
    canManageExams: boolean;
}

const getExamResultLabel = (exam: CourseExam) => {
    if (exam.theoryPoints !== null) return `${exam.theoryPoints}/74 pkt`;
    if (exam.practicePassed === true) return 'Praktyka zdana';
    if (exam.practicePassed === false) return 'Praktyka niezdana';
    return '—';
};

const canEditExam = (exam: CourseExam) => exam.examKind === 'INTERNAL';

const ExamResult = ({ exam }: { exam: CourseExam }) => (
    <div className="space-y-1">
        <div className="text-sm">{getExamResultLabel(exam)}</div>
        {exam.resultNote ? (
            <div className="text-muted-foreground max-w-80 text-xs leading-relaxed">
                {exam.resultNote}
            </div>
        ) : null}
    </div>
);

const ExamTerm = ({ exam }: { exam: CourseExam }) =>
    exam.scheduledAt ? (
        <DateTime date={exam.scheduledAt} format="datetime" />
    ) : (
        <span className="text-muted-foreground">Bez terminu</span>
    );

const ExamKindAndType = ({ exam }: { exam: CourseExam }) => (
    <span>
        {getCourseExamKindLabel(exam.examKind)} ·{' '}
        {getCourseExamTypeLabel(exam.examType)}
    </span>
);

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

            <EntityTable className="hidden md:block">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Kursant</TableHead>
                            <TableHead>Egzamin</TableHead>
                            <TableHead>Termin</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Wynik</TableHead>
                            {canManageExams ? (
                                <TableHead className="w-0 text-right">
                                    Akcje
                                </TableHead>
                            ) : null}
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
                                    <ExamKindAndType exam={exam} />
                                </TableCell>
                                <TableCell>
                                    <ExamTerm exam={exam} />
                                </TableCell>
                                <TableCell>
                                    <ExamStatusBadge status={exam.status} />
                                </TableCell>
                                <TableCell>
                                    <ExamResult exam={exam} />
                                </TableCell>
                                {canManageExams ? (
                                    <TableCell className="text-right">
                                        {canEditExam(exam) ? (
                                            <ExamDialog
                                                schoolUuid={schoolUuid}
                                                students={students}
                                                exam={exam}
                                            />
                                        ) : null}
                                    </TableCell>
                                ) : null}
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </EntityTable>
        </>
    );
};
