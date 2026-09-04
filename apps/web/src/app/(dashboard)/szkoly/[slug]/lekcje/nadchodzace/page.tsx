import type { SearchParams } from 'nuqs/server';

import { getLicenseCategories } from '@/lib/category/api';
import { privatePageMetadata } from '@/lib/seo/metadata';

import {
    getSchoolLessonSchedulingOptions,
    getSchoolLessons,
} from '../../lib/api';
import { loadSchoolLessonsSearchParams } from '../lib/searchParams';
import { UpcomingLessons } from './components/UpcomingLessons';
import { groupUpcomingLessonsByDay } from './lib/utils';

export const metadata = privatePageMetadata(
    'Nadchodzące jazdy',
    'Sprawdzaj najbliższe lekcje praktyczne i przygotuj zespół do realizacji grafiku.',
);
interface UpcomingLessonsPageProps {
    params: Promise<{ slug: string }>;
    searchParams: Promise<SearchParams>;
}

const UpcomingLessonsPage = async ({
    params,
    searchParams,
}: UpcomingLessonsPageProps) => {
    const [{ slug }, filters] = await Promise.all([
        params,
        loadSchoolLessonsSearchParams(searchParams),
    ]);
    const [lessons, schedulingOptions, categories] = await Promise.all([
        getSchoolLessons(slug, {
            status: 'SCHEDULED',
            scope: 'upcoming',
            search: filters.szukaj,
            term: filters.termin,
            category: filters.kategoria,
            limit: filters.limit,
            offset: filters.offset,
        }),
        getSchoolLessonSchedulingOptions(slug),
        getLicenseCategories(),
    ]);
    const groupedLessons = groupUpcomingLessonsByDay(lessons.items);

    return (
        <UpcomingLessons
            schoolSlug={slug}
            groupedLessons={groupedLessons}
            totalCount={lessons.totalCount}
            schedulingOptions={schedulingOptions}
            categories={categories}
            hasActiveFilters={Boolean(
                filters.szukaj || filters.termin || filters.kategoria,
            )}
        />
    );
};

export default UpcomingLessonsPage;
