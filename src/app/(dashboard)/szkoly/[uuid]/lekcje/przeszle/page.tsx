import type { SearchParams } from 'nuqs/server';

import { getSchoolLessons } from '../../lib/api';
import { loadSchoolLessonsSearchParams } from '../lib/searchParams';
import { UpcomingLessons } from '../nadchodzace/components/UpcomingLessons';
import { groupPastLessonsByDay } from '../nadchodzace/lib/utils';

export default async function PastLessonsPage({
    params,
    searchParams,
}: {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<SearchParams>;
}) {
    const [{ uuid }, pagination] = await Promise.all([
        params,
        loadSchoolLessonsSearchParams(searchParams),
    ]);
    const lessons = await getSchoolLessons(uuid, {
        status: ['SCHEDULED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'],
        scope: 'past',
        limit: pagination.limit,
        offset: pagination.offset,
    });
    const groupedLessons = groupPastLessonsByDay(lessons.items);

    return (
        <UpcomingLessons
            schoolUuid={uuid}
            groupedLessons={groupedLessons}
            totalCount={lessons.totalCount}
            emptyMessage="Brak przeszłych lekcji."
            showFilters={false}
        />
    );
}
