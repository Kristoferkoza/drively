import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';

/** After this exam the learner waits for nobody, so every what-now block has to know. */
export const hasPassedStatePracticalExam = (course: MyCourse | null): boolean =>
    (course?.exams ?? []).some(
        (exam) =>
            exam.examKind === 'STATE' &&
            exam.examType === 'PRACTICAL' &&
            exam.status === 'PASSED',
    );
