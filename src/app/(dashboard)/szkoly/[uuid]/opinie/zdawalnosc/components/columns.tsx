import { createColumn } from '@/components/static-table';
import { DateTime } from '@/components/time/DateTime';

import type { CourseExam } from '@/lib/course-exams/schemas';

import { ExamStatusBadge } from '../../../kursanci/egzaminy/components/ExamStatusBadge';

export const practicalExamAttemptColumns = [
    createColumn<CourseExam>({
        header: 'Kursant',
        cell: (attempt) => (
            <div>
                <div className="font-bold">{attempt.studentName}</div>
                <div className="text-muted-foreground text-xs">
                    {attempt.courseLabel || 'Kurs'}
                </div>
            </div>
        ),
    }),
    createColumn<CourseExam, string>({
        accessorKey: 'category',
        header: 'Kategoria',
        cell: (_attempt, category) => `Kat. ${category}`,
    }),
    createColumn<CourseExam>({
        header: 'Termin',
        cell: (attempt) =>
            attempt.scheduledAt ? (
                <DateTime date={attempt.scheduledAt} format="datetime" />
            ) : (
                'Bez terminu'
            ),
    }),
    createColumn<CourseExam>({
        header: 'Status',
        cell: (attempt) => <ExamStatusBadge status={attempt.status} />,
    }),
    createColumn<CourseExam>({
        header: 'Uwagi',
        cell: (attempt) => attempt.resultNote || '—',
        cellClassName: 'text-muted-foreground max-w-64 text-sm',
    }),
];
