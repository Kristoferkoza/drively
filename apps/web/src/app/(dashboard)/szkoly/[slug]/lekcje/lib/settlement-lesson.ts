import { appendQueryString, schoolRoutes } from '@/lib/routes';

export const getSettlementLessonAnchor = (lessonUuid: string) =>
    `jazda-${lessonUuid}`;

// The list marks the lesson and the fragment scrolls to it. The list keeps time
// order, so the oldest lessons, which every queue names first, are on page one.
export const getSettlementLessonPath = (
    schoolSlug: string,
    lessonUuid: string,
) =>
    `${appendQueryString(
        schoolRoutes.lessonTab.format({ schoolSlug, tab: 'rozliczenia' }),
        new URLSearchParams({ jazda: lessonUuid }),
    )}#${getSettlementLessonAnchor(lessonUuid)}`;
