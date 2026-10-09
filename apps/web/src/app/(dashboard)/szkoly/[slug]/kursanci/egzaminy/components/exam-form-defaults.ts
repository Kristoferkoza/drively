import { splitScheduledAtParts } from '@/lib/course-exams/scheduled-at-parts';
import type {
    CourseExam,
    CourseExamExaminerOption,
    CourseExamStudentOption,
} from '@/lib/course-exams/schemas';
import { formatDate } from '@/lib/formatters/date';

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
    CourseExamStudentOption,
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

/** The start date tells apart repeat enrolments: it is always filled and always differs. */
const studentOptionLabel = ({
    fullName,
    category,
    startedAt,
}: StudentOptionLabelSource): string =>
    `${fullName} · Kat. ${category} · od ${formatDate(startedAt)}`;

/** The assigned student is added explicitly, because a correction may name someone off the roster. */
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

/** The recorded examiner stays even when no longer eligible, or the exam would read as unassigned. */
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
    exam?: CourseExam,
) => {
    const { scheduledDate, scheduledTime } = splitScheduledAtParts(
        exam?.scheduledAt ?? null,
    );

    return {
        schoolSlug,
        examUuid: exam?.uuid,
        // From the general list nobody is picked: a wrong learner is the one slip validation cannot catch.
        enrollmentUuid: exam?.enrollmentUuid ?? '',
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
        // Lets the backend detect that someone else saved a
        // change to this exam after this form was opened, instead of
        // silently overwriting it.
        expectedUpdatedAt: exam?.updatedAt.toISOString(),
    };
};
