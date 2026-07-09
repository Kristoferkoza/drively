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
    params: Promise<{ uuid: string }>;
    searchParams: Promise<SearchParams>;
}

const UpcomingLessonsPage = async ({
    params,
    searchParams,
}: UpcomingLessonsPageProps) => {
    const [{ uuid }, filters] = await Promise.all([
        params,
        loadSchoolLessonsSearchParams(searchParams),
    ]);
    const [lessons, schedulingOptions, categories] = await Promise.all([
        getSchoolLessons(uuid, {
            status: 'SCHEDULED',
            scope: 'upcoming',
            search: filters.szukaj,
            term: filters.termin,
            category: filters.kategoria,
            limit: filters.limit,
            offset: filters.offset,
        }),
        getSchoolLessonSchedulingOptions(uuid),
        getLicenseCategories(),
    ]);
    const groupedLessons = groupUpcomingLessonsByDay(lessons.items);

    return (
        <UpcomingLessons
            schoolUuid={uuid}
            groupedLessons={groupedLessons}
            totalCount={lessons.totalCount}
            schedulingOptions={schedulingOptions}
            categories={categories}
        />
    );
};

export default UpcomingLessonsPage;
