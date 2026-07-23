import { splitScheduledAtParts } from '@/lib/course-exams/scheduledAtParts';
import type { CourseExam } from '@/lib/course-exams/schemas';

import type { SchoolStudent } from '../../lib/schemas';

const formatPracticePassed = (practicePassed: boolean | null): string => {
    if (practicePassed === true) return 'true';
    if (practicePassed === false) return 'false';
    return '';
};

export const getExamDefaultFormValues = (
    schoolSlug: string,
    students: SchoolStudent[],
    exam?: CourseExam,
) => {
    const { scheduledDate, scheduledTime } = splitScheduledAtParts(
        exam?.scheduledAt ?? null,
    );

    return {
        schoolSlug,
        examUuid: exam?.uuid,
        enrollmentUuid: exam?.enrollmentUuid ?? students[0]?.uuid ?? '',
        examKind: 'INTERNAL' as const,
        examType: exam?.examType ?? 'THEORY',
        status: exam?.status ?? 'SCHEDULED',
        scheduledDate,
        scheduledTime,
        theoryPoints: exam?.theoryPoints ?? '',
        practicePassed: formatPracticePassed(exam?.practicePassed ?? null),
        resultNote: exam?.resultNote ?? '',
    };
};
