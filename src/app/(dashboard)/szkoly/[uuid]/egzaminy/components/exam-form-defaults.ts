import type { CourseExam } from '@/lib/course-exams/schemas';

import type { SchoolStudent } from '../../kursanci/lib/schemas';

const formatDateTimeLocal = (date: Date | null): string => {
    if (!date) return '';
    const offset = date.getTimezoneOffset() * 60_000;
    return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

const getScheduledDate = (date: Date | null): string =>
    formatDateTimeLocal(date).slice(0, 10);

const getScheduledTime = (date: Date | null): string =>
    formatDateTimeLocal(date).slice(11, 16);

const formatPracticePassed = (practicePassed: boolean | null): string => {
    if (practicePassed === true) return 'true';
    if (practicePassed === false) return 'false';
    return '';
};

export const getExamDefaultFormValues = (
    schoolUuid: string,
    students: SchoolStudent[],
    exam?: CourseExam,
) => ({
    schoolUuid,
    examUuid: exam?.uuid,
    enrollmentUuid: exam?.enrollmentUuid ?? students[0]?.uuid ?? '',
    examKind: 'INTERNAL' as const,
    examType: exam?.examType ?? 'THEORY',
    status: exam?.status ?? 'SCHEDULED',
    scheduledDate: getScheduledDate(exam?.scheduledAt ?? null),
    scheduledTime: getScheduledTime(exam?.scheduledAt ?? null),
    theoryPoints: exam?.theoryPoints ?? '',
    practicePassed: formatPracticePassed(exam?.practicePassed ?? null),
    resultNote: exam?.resultNote ?? '',
});
