import { createColumn } from '@/components/static-table';
import { DateTime } from '@/components/time/DateTime';

import type { CourseExam } from '@/lib/course-exams/schemas';
import {
    getCourseExamKindLabel,
    getCourseExamTypeLabel,
} from '@/lib/status/exams';

import type { SchoolStudent } from '../../kursanci/lib/schemas';
import { ExamDialog } from './ExamDialog';
import { ExamStatusBadge } from './ExamStatusBadge';

interface ExamColumnsParams {
    schoolUuid: string;
    students: SchoolStudent[];
    canManageExams: boolean;
}

const getExamResultLabel = (exam: CourseExam) => {
    if (exam.theoryPoints !== null) return `${exam.theoryPoints}/74 pkt`;
    if (exam.practicePassed === true) return 'Praktyka zdana';
    if (exam.practicePassed === false) return 'Praktyka niezdana';
    return '—';
};

export const canEditExam = (exam: CourseExam) => exam.examKind === 'INTERNAL';

export const ExamResult = ({ exam }: { exam: CourseExam }) => (
    <div className="space-y-1">
        <div className="text-sm">{getExamResultLabel(exam)}</div>
        {exam.resultNote && (
            <div className="text-muted-foreground max-w-80 text-xs leading-relaxed">
                {exam.resultNote}
            </div>
        )}
    </div>
);

export const ExamTerm = ({ exam }: { exam: CourseExam }) =>
    exam.scheduledAt ? (
        <DateTime date={exam.scheduledAt} format="datetime" />
    ) : (
        <span className="text-muted-foreground">Bez terminu</span>
    );

export const ExamKindAndType = ({ exam }: { exam: CourseExam }) => (
    <span>
        {getCourseExamKindLabel(exam.examKind)} ·{' '}
        {getCourseExamTypeLabel(exam.examType)}
    </span>
);

export const getExamColumns = ({
    schoolUuid,
    students,
    canManageExams,
}: ExamColumnsParams) => [
    createColumn<CourseExam>({
        header: 'Kursant',
        cell: (exam) => (
            <div>
                <div className="font-bold">{exam.studentName}</div>
                <div className="text-muted-foreground text-xs">
                    Kat. {exam.category} · {exam.courseLabel || 'Kurs'}
                </div>
            </div>
        ),
    }),
    createColumn<CourseExam>({
        header: 'Egzamin',
        cell: (exam) => <ExamKindAndType exam={exam} />,
    }),
    createColumn<CourseExam>({
        header: 'Termin',
        cell: (exam) => <ExamTerm exam={exam} />,
    }),
    createColumn<CourseExam>({
        header: 'Status',
        cell: (exam) => <ExamStatusBadge status={exam.status} />,
    }),
    createColumn<CourseExam>({
        header: 'Wynik',
        cell: (exam) => <ExamResult exam={exam} />,
    }),
    ...(canManageExams
        ? [
              createColumn<CourseExam>({
                  header: 'Akcje',
                  headerClassName: 'w-0 text-right',
                  cellClassName: 'text-right',
                  cell: (exam) =>
                      canEditExam(exam) ? (
                          <ExamDialog
                              schoolUuid={schoolUuid}
                              students={students}
                              exam={exam}
                          />
                      ) : null,
                  width: 'fit',
              }),
          ]
        : []),
];
