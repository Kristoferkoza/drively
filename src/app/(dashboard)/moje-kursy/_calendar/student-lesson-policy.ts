const MILLISECONDS_PER_HOUR = 60 * 60 * 1000;

/**
 * Polityka zmian rezerwacji przez kursanta.
 *
 * Backend waliduje autorytatywnie; ten helper steruje tylko widocznością akcji
 * w kalendarzu, więc musi używać dokładnie tej samej reguły:
 * teraz + okno <= start jazdy.
 */
export const canStudentModifyLesson = (
    startsAt: Date,
    policyHours: number,
    now: Date = new Date(),
): boolean =>
    now.getTime() + policyHours * MILLISECONDS_PER_HOUR <= startsAt.getTime();

/**
 * Odwołanie (w przeciwieństwie do przełożenia) jest możliwe aż do startu
 * jazdy - po oknie polityki godziny przepadają (BE: hours_forfeited).
 */
export const canStudentCancelLesson = (
    startsAt: Date,
    now: Date = new Date(),
): boolean => now.getTime() < startsAt.getTime();

export const formatStudentLessonPolicyLine = (policyHours: number): string =>
    policyHours === 0
        ? 'Możesz odwołać lub przełożyć jazdę do jej startu.'
        : `Możesz odwołać lub przełożyć jazdę najpóźniej ${policyHours} h przed startem.`;
