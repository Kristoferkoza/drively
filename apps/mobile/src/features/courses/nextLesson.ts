import { formatDate } from '@/lib/date';

import { type MyCourse } from './api';

// The learner's words for the backend's `awaiting_school_confirmation`, the same
// as on web: the lesson ended and nobody has recorded it yet.
export const AWAITING_LESSON_ENTRY_LABEL = 'Czeka na wpis';
export const AWAITING_LESSON_ENTRY_DESCRIPTION =
    'Instruktor albo biuro zapisze, czy jazda się odbyła. Odbyta jazda doliczy się do Twoich godzin praktyki.';

// The backend already localises the lesson, so the strings are reformatted rather
// than re-parsed through `Date`, which is what keeps a late-evening lesson from
// sliding a day on a phone set to another zone.
export const formatLessonWhen = (lesson: {
    date: string;
    startTime: string;
    endTime: string;
}): string => {
    const day = formatDate(lesson.date);
    const from = lesson.startTime.slice(0, 5);
    const to = lesson.endTime.slice(0, 5);
    return [day, from && to ? `${from}-${to}` : from]
        .filter(Boolean)
        .join(', ');
};

/** "Najbliższa jazda" wherever the app shows it: the lesson the backend picked, or the wait for its entry. */
export const describeNextLesson = (
    course: Pick<
        MyCourse,
        'nextLesson' | 'nextLessonAwaitingSchoolConfirmation'
    >,
): string | null => {
    if (course.nextLessonAwaitingSchoolConfirmation) {
        return AWAITING_LESSON_ENTRY_LABEL;
    }
    return course.nextLesson ? formatLessonWhen(course.nextLesson) : null;
};
