import { splitScheduledAtParts } from '@/lib/course-exams/scheduledAtParts';
import type {
    CourseExam,
    CourseExamExaminerOption,
} from '@/lib/course-exams/schemas';
import { formatDate } from '@/lib/formatters/date';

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
    'uuid' | 'fullName' | 'category' | 'startedAt'
>;
type ExamOptionSource = Pick<
    CourseExam,
    'enrollmentUuid' | 'studentName' | 'category' | 'startedAt'
>;
type ExamExaminerOptionSource = Pick<
    CourseExam,
    'examinerUuid' | 'examinerName'
>;

interface StudentOptionLabelSource {
    fullName: string;
    category: string;
    startedAt: Date;
}

/**
 * One row of the "Kursant" select. The course start date is what tells
 * apart a student enrolled several times in the same category: five rows
 * reading "Natalia Kowal · Kat. B" used to look identical (QA-11). The
 * owner picked the start date over the instructor (often unassigned at
 * enrolment or after an import) and the course name (usually the same
 * across those enrolments), because it is always filled and always differs
 * between one person's enrolments.
 */
const studentOptionLabel = ({
    fullName,
    category,
    startedAt,
}: StudentOptionLabelSource): string =>
    `${fullName} · Kat. ${category} · od ${formatDate(startedAt)}`;

/**
 * Options for the "Kursant" select, listing the currently assigned student
 * first (when editing) followed by every other student.
 *
 * `students` is the active roster, so a correction onto an exam whose
 * student has since left it would otherwise drop that student from the
 * list entirely. Their option is always added explicitly instead of relying
 * on them still being in `students`, and the exam carries its own start
 * date so that row reads like every other one.
 */
export const getExamStudentOptions = (
    students: ExamStudentOptionSource[],
    exam?: ExamOptionSource,
): ExamSelectOption[] => {
    const otherStudentOptions = students
        .filter((student) => student.uuid !== exam?.enrollmentUuid)
        .map((student) => ({
            value: student.uuid,
            label: studentOptionLabel(student),
        }));

    if (!exam) return otherStudentOptions;

    return [
        {
            value: exam.enrollmentUuid,
            label: studentOptionLabel({
                fullName: exam.studentName,
                category: exam.category,
                startedAt: exam.startedAt,
            }),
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
