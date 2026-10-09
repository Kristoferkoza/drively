import { schoolRoutes } from '@/lib/routes';

const LESSON_LIST_TABS = [
    'nadchodzace',
    'przeszle',
    'do-uzupelnienia',
    'rozliczenia',
] as const;

const PARSE_BASE = 'http://localhost';

/**
 * The lesson list a documentation page returns to, with its filters. Only a
 * lesson list of this school counts; anything else falls back to upcoming.
 */
export const resolveLessonReturnHref = (
    schoolSlug: string,
    value: unknown,
): string => {
    const fallback = schoolRoutes.lessonTab.format({
        schoolSlug,
        tab: 'nadchodzace',
    });
    if (typeof value !== 'string' || !value.startsWith('/')) return fallback;

    const url = new URL(value, PARSE_BASE);
    const isLessonList =
        url.origin === PARSE_BASE &&
        LESSON_LIST_TABS.some(
            (tab) =>
                url.pathname ===
                schoolRoutes.lessonTab.format({ schoolSlug, tab }),
        );

    return isLessonList ? `${url.pathname}${url.search}` : fallback;
};

export const withLessonReturn = (href: string, returnHref: string) =>
    `${href}?${new URLSearchParams({ powrot: returnHref }).toString()}`;

export const readLessonReturnParam = (
    searchParams: Record<string, string | string[] | undefined>,
) => searchParams.powrot;
