const MILLISECONDS_PER_HOUR = 60 * 60 * 1000;

/** The backend validates authoritatively; this only drives visibility, so it uses the same rule. */
export const canStudentModifyLesson = (
    startsAt: Date,
    policyHours: number,
    now: Date = new Date(),
): boolean =>
    now.getTime() + policyHours * MILLISECONDS_PER_HOUR <= startsAt.getTime();

/** Cancelling, unlike rescheduling, runs to the lesson start; past the window hours are forfeited. */
export const canStudentCancelLesson = (
    startsAt: Date,
    now: Date = new Date(),
): boolean => now.getTime() < startsAt.getTime();

export const formatStudentLessonPolicyLine = (policyHours: number): string =>
    policyHours === 0
        ? 'Możesz odwołać lub przełożyć jazdę do jej startu.'
        : `Możesz odwołać lub przełożyć jazdę najpóźniej ${policyHours} godz. przed startem.`;
