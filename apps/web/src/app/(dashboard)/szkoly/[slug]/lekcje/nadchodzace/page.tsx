import type { SearchParams } from 'nuqs/server';

import { getLicenseCategories } from '@/lib/category/api';
import { privatePageMetadata } from '@/lib/seo/metadata';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import {
    getSchoolLessonSchedulingOptions,
    getSchoolLessons,
} from '../../lib/api/school';
import { getUpcomingLessonsEmptyState } from '../../shared/lib/empty-states';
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
    // The layout above has resolved the same access; `cache` reuses it.
    const access = await getSchoolAccessOrForbidden(slug);
    const empty = isSchoolAreaDenied(access)
        ? null
        : getUpcomingLessonsEmptyState(access, slug);

    return (
        <UpcomingLessons
            schoolSlug={slug}
            groupedLessons={groupedLessons}
            totalCount={lessons.totalCount}
            schedulingOptions={schedulingOptions}
            categories={categories}
            emptyMessage={empty?.description}
            emptyAction={empty?.action}
            hasActiveFilters={Boolean(
                filters.szukaj || filters.termin || filters.kategoria,
            )}
        />
    );
};

export default UpcomingLessonsPage;
