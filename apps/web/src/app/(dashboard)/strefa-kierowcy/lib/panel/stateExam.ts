import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';

/**
 * The end of the road: after this exam the learner waits for nobody, so every
 * block that says "what now" has to know there is no "now" left.
 */
export const hasPassedStatePracticalExam = (course: MyCourse | null): boolean =>
    (course?.exams ?? []).some(
        (exam) =>
            exam.examKind === 'STATE' &&
            exam.examType === 'PRACTICAL' &&
            exam.status === 'PASSED',
    );
