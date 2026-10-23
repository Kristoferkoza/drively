import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';

export const isPassedStatePracticalExam = (
    exam: MyCourse['exams'][number],
): boolean =>
    exam.examKind === 'STATE' &&
    exam.examType === 'PRACTICAL' &&
    exam.status === 'PASSED';

/** After this exam the learner waits for nobody, so every what-now block has to know. */
export const hasPassedStatePracticalExam = (course: MyCourse | null): boolean =>
    (course?.exams ?? []).some(isPassedStatePracticalExam);
