import type { SearchParams } from 'nuqs/server';
import { z } from 'zod';

import { getLicenseCategories } from '@/lib/category/api';
import { privatePageMetadata } from '@/lib/seo/metadata';

import {
    getSchoolLessonSchedulingOptions,
    getSchoolLessons,
} from '../../lib/api/school';
import { loadSchoolLessonsSearchParams } from '../lib/searchParams';
import { UpcomingLessons } from '../nadchodzace/components/UpcomingLessons';
import { groupPastLessonsByDay } from '../nadchodzace/lib/utils';

export const metadata = privatePageMetadata(
    'Historia jazd',
    'Przeglądaj zrealizowane lekcje praktyczne i ich dokumentację.',
);
const PastLessonsPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ slug: string }>;
    searchParams: Promise<SearchParams>;
}) => {
    const [{ slug }, filters] = await Promise.all([
        params,
        loadSchoolLessonsSearchParams(searchParams),
    ]);
    // A hand-edited address must not turn the list into a refusal.
    const instructorUuid = z.uuid().safeParse(filters.instruktor).data;
    const [lessons, categories, schedulingOptions] = await Promise.all([
        getSchoolLessons(slug, {
            status: ['SCHEDULED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'],
            scope: 'past',
            search: filters.szukaj,
            category: filters.kategoria,
            instructorUuid,
            limit: filters.limit,
            offset: filters.offset,
        }),
        getLicenseCategories(),
        getSchoolLessonSchedulingOptions(slug),
    ]);
    const groupedLessons = groupPastLessonsByDay(lessons.items);

    return (
        <UpcomingLessons
            schoolSlug={slug}
            groupedLessons={groupedLessons}
            totalCount={lessons.totalCount}
            emptyMessage="Brak przeszłych lekcji."
            categories={categories}
            instructors={schedulingOptions?.instructors}
            // The term options look ahead (today, tomorrow, next 7 days), so history keeps search and category.
            showTermFilter={false}
            hasActiveFilters={Boolean(
                filters.szukaj || filters.kategoria || instructorUuid,
            )}
        />
    );
};

export default PastLessonsPage;
