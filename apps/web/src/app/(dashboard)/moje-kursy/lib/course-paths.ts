import { myCourseRoutes } from '@/lib/routes';

export const COURSE_PATHS = (courseUuid: string) => [
    myCourseRoutes.list.format(),
    myCourseRoutes.details.format({ courseUuid }),
];

// The moves under "Teraz" link to the card holding the decision, not just to the page.
export const COURSE_NEXT_LESSON_ANCHOR = 'najblizsza-jazda';
export const COURSE_INSTRUCTOR_PROPOSAL_ANCHOR = 'propozycja-instruktora';
export const COURSE_PAYMENT_ANCHOR = 'platnosc';
export const COURSE_LESSON_CARDS_ANCHOR = 'karty-do-podpisu';
