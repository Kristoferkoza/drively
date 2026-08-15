import { createColumn } from '@/components/static-table';
import { ExamStatusBadge } from '@/components/status';
import { DateTime } from '@/components/time/DateTime';

import type { CourseExam } from '@/lib/course-exams/schemas';
import {
    getCourseExamKindLabel,
    getCourseExamTypeLabel,
} from '@/lib/status/exams';

import type { SchoolStudent } from '../../lib/schemas';
import { ExamDialog } from './ExamDialog';

interface ExamColumnsParams {
    schoolSlug: string;
    students: SchoolStudent[];
    canManageExams: boolean;
}

const getExamResultLabel = (exam: CourseExam) => {
    if (exam.theoryPoints !== null) return `${exam.theoryPoints}/74 pkt`;
    if (exam.practicePassed === true) return 'Praktyka zdana';
    if (exam.practicePassed === false) return 'Praktyka niezdana';
    return '-';
};

const canEditExam = (exam: CourseExam) => exam.examKind === 'INTERNAL';

const ExamResult = ({ exam }: { exam: CourseExam }) => (
    <div className="space-y-1">
        <div className="text-sm">{getExamResultLabel(exam)}</div>
        {exam.resultNote && (
            <div className="text-muted-foreground max-w-80 text-xs leading-relaxed">
                {exam.resultNote}
            </div>
        )}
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

export const getExamColumns = ({
    schoolSlug,
    students,
    canManageExams,
}: ExamColumnsParams) => [
    createColumn<CourseExam>({
        header: 'Kursant',
        role: 'title',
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
        role: 'meta',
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
                  role: 'action',
                  headerClassName: 'w-0 text-right',
                  cellClassName: 'text-right',
                  cell: (exam) =>
                      canEditExam(exam) ? (
                          <ExamDialog
                              schoolSlug={schoolSlug}
                              students={students}
                              exam={exam}
                          />
                      ) : null,
                  width: 'fit',
              }),
          ]
        : []),
];
