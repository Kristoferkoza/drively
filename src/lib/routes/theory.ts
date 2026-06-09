import { appendQueryString, routePath } from './path';

export const theoryRoutes = {
    dashboard: routePath('/teoria'),
    category: routePath('/teoria/kategorie/{categoryId}'),
    quickReview: routePath('/teoria/szybka-powtorka'),
    mistakes: routePath('/teoria/twoje-bledy'),
    exam: routePath('/teoria/egzamin-probny'),
    examHistory: routePath('/teoria/historia-egzaminow'),
    plans: routePath('/teoria/plany'),
} as const;

export const getTheoryDashboardPath = (
    licenseCategoryCode?: string,
): string => {
    const pathname = theoryRoutes.dashboard.format();

    if (!licenseCategoryCode) return pathname;

    return appendQueryString(
        pathname,
        new URLSearchParams({ licenseCategory: licenseCategoryCode }),
    );
};
