import Link from 'next/link';

import { createColumn } from '@/components/static-table';
import { ExamStatusBadge } from '@/components/status';
import { DateTime } from '@/components/time/DateTime';

import type { CourseExam } from '@/lib/course-exams/schemas';
import { schoolRoutes } from '@/lib/routes';

// The listed attempts follow the reader's roster scope, so a reader who may open
// student cards can open each one named here; without that, the name stays text.
export const getPracticalExamAttemptColumns = (
    studentCardSchoolSlug?: string,
) => [
    createColumn<CourseExam>({
        header: 'Kursant',
        cell: (attempt) => (
            <div>
                {studentCardSchoolSlug ? (
                    <Link
                        href={schoolRoutes.student.format({
                            schoolSlug: studentCardSchoolSlug,
                            courseUuid: attempt.enrollmentUuid,
                        })}
                        className="focus-visible:focus-ring inline-flex items-center rounded-sm font-bold underline-offset-4 hover:underline max-sm:min-h-11"
                    >
                        {attempt.studentName}
                    </Link>
                ) : (
                    <div className="font-bold">{attempt.studentName}</div>
                )}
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
        cell: (attempt) => attempt.resultNote || '-',
        cellClassName: 'text-muted-foreground max-w-64 text-sm',
    }),
];
