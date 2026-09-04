const MILLISECONDS_PER_HOUR = 60 * 60 * 1000;

/**
 * Policy for booking changes made by a student.
 *
 * The backend validates authoritatively; this helper only drives the visibility
 * of calendar actions, so it must use exactly the same rule:
 * now + window <= lesson start.
 */
export const canStudentModifyLesson = (
    startsAt: Date,
    policyHours: number,
    now: Date = new Date(),
): boolean =>
    now.getTime() + policyHours * MILLISECONDS_PER_HOUR <= startsAt.getTime();

/**
 * Cancelling (unlike rescheduling) is possible right up to the lesson start -
 * past the policy window the hours are forfeited (BE: hours_forfeited).
 */
export const canStudentCancelLesson = (
    startsAt: Date,
    now: Date = new Date(),
): boolean => now.getTime() < startsAt.getTime();

export const formatStudentLessonPolicyLine = (policyHours: number): string =>
    policyHours === 0
        ? 'Możesz odwołać lub przełożyć jazdę do jej startu.'
        : `Możesz odwołać lub przełożyć jazdę najpóźniej ${policyHours} godz. przed startem.`;
