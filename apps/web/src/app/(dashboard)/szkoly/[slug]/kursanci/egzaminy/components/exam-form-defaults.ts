import { splitScheduledAtParts } from '@/lib/course-exams/scheduledAtParts';
import type { CourseExam } from '@/lib/course-exams/schemas';

import type { SchoolStudent } from '../../lib/schemas';

const formatPracticePassed = (practicePassed: boolean | null): string => {
    if (practicePassed === true) return 'true';
    if (practicePassed === false) return 'false';
    return '';
};

interface ExamStudentOption {
    value: string;
    label: string;
}

type ExamStudentOptionSource = Pick<
    SchoolStudent,
    'uuid' | 'fullName' | 'category'
>;
type ExamOptionSource = Pick<
    CourseExam,
    'enrollmentUuid' | 'studentName' | 'category'
>;

/**
 * Options for the "Kursant" select, listing the currently assigned student
 * first (when editing) followed by every other student.
 *
 * `students` is the active roster, so a correction onto an exam whose
 * student has since left it would otherwise drop that student from the
 * list entirely. Their option is always added explicitly instead of relying
 * on them still being in `students`.
 */
export const getExamStudentOptions = (
    students: ExamStudentOptionSource[],
    exam?: ExamOptionSource,
): ExamStudentOption[] => {
    const otherStudentOptions = students
        .filter((student) => student.uuid !== exam?.enrollmentUuid)
        .map((student) => ({
            value: student.uuid,
            label: `${student.fullName} · Kat. ${student.category}`,
        }));

    if (!exam) return otherStudentOptions;

    return [
        {
            value: exam.enrollmentUuid,
            label: `${exam.studentName} · Kat. ${exam.category}`,
        },
        ...otherStudentOptions,
    ];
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
