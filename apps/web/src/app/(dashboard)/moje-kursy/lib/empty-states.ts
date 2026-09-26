import { myCourseRoutes } from '@/lib/routes';
import { isActiveCourseStatus } from '@/lib/status/courses';

import type { MyCourse } from './schemas';

interface EmptyStateCopy {
    description: string;
    action: { href: string; label: string } | null;
}

// One active course has one place to book from; with several, the list below is it.
export const getNoLessonEmptyState = (courses: MyCourse[]): EmptyStateCopy => {
    const active = courses.filter((course) =>
        isActiveCourseStatus(course.status),
    );
    const [only] = active;

    if (active.length === 1 && only)
        return {
            description:
                'Masz aktywny kurs, ale nie masz jeszcze zaplanowanej najbliższej jazdy.',
            action: {
                href: myCourseRoutes.detailsBooking.format({
                    courseUuid: only.uuid,
                }),
                label: 'Przejdź do jazd',
            },
        };
    return {
        description:
            'Żaden z Twoich aktywnych kursów nie ma jeszcze zaplanowanej jazdy. Jazdy umówisz w wybranym kursie poniżej.',
        action: null,
    };
};

// A course reaches this list when the school records the enrolment, so the
// learner is told that, and whom to ask when it does not come.
export const NO_COURSES_DESCRIPTION =
    'Kurs pojawi się tutaj, gdy szkoła wpisze Twój zapis. Jeśli zapis już był, a kursu nie widzisz, odezwij się do swojej szkoły.';
