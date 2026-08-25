import { splitScheduledAtParts } from '@/lib/course-exams/scheduledAtParts';
import type {
    CourseExam,
    CourseExamExaminerOption,
} from '@/lib/course-exams/schemas';

import type { SchoolStudent } from '../../lib/schemas';

const formatPracticePassed = (practicePassed: boolean | null): string => {
    if (practicePassed === true) return 'true';
    if (practicePassed === false) return 'false';
    return '';
};

interface ExamSelectOption {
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
type ExamExaminerOptionSource = Pick<
    CourseExam,
    'examinerUuid' | 'examinerName'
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
): ExamSelectOption[] => {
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

/**
 * Options for the "Egzaminator" select: every staff member currently
 * eligible to be named examiner, plus the exam's own recorded examiner even
 * when they no longer qualify (deactivated, or lost `exams:manage` since).
 *
 * Without the fallback branch, an examiner who left the eligible list would
 * disappear from the picker with no way to tell who they still are, and the
 * option list rendering with nothing selected would read as "nobody
 * assigned" for an exam that in fact has an examiner (QA-WEB-062 review).
 */
export const getExamExaminerOptions = (
    options: CourseExamExaminerOption[],
    exam?: ExamExaminerOptionSource,
): ExamSelectOption[] => {
    const otherOptions = options
        .filter((option) => option.uuid !== exam?.examinerUuid)
        .map((option) => ({ value: option.uuid, label: option.name }));

    if (!exam?.examinerUuid) return otherOptions;

    const current = options.find((option) => option.uuid === exam.examinerUuid);
    return [
        {
            value: exam.examinerUuid,
            label: current?.name || exam.examinerName || 'Nieaktywny pracownik',
        },
        ...otherOptions,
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
        examinerUuid: exam?.examinerUuid ?? '',
        courseScope: exam?.courseScope ?? '',
        // QA-WEB-068: lets the backend detect that someone else saved a
        // change to this exam after this form was opened, instead of
        // silently overwriting it.
        expectedUpdatedAt: exam?.updatedAt.toISOString(),
    };
};
