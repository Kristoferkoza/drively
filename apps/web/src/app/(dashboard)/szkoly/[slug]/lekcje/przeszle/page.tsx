import type { SearchParams } from 'nuqs/server';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolLessons } from '../../lib/api';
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
    const [{ slug }, pagination] = await Promise.all([
        params,
        loadSchoolLessonsSearchParams(searchParams),
    ]);
    const lessons = await getSchoolLessons(slug, {
        status: ['SCHEDULED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'],
        scope: 'past',
        limit: pagination.limit,
        offset: pagination.offset,
    });
    const groupedLessons = groupPastLessonsByDay(lessons.items);

    return (
        <UpcomingLessons
            schoolSlug={slug}
            groupedLessons={groupedLessons}
            totalCount={lessons.totalCount}
            emptyMessage="Brak przeszłych lekcji."
            showFilters={false}
        />
    );
};

export default PastLessonsPage;
