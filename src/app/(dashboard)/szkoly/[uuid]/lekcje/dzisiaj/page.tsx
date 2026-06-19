import type { SearchParams } from 'nuqs/server';

import {
    getSchoolLessonSchedulingOptions,
    getSchoolLessons,
} from '../../lib/api';
import { loadSchoolLessonsSearchParams } from '../lib/searchParams';
import { UpcomingLessons } from '../nadchodzace/components/UpcomingLessons';
import { groupLessonsByDay } from '../nadchodzace/lib/utils';

interface TodayLessonsPageProps {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<SearchParams>;
}

export default async function TodayLessonsPage({
    params,
    searchParams,
}: TodayLessonsPageProps) {
    const [{ uuid }, pagination] = await Promise.all([
        params,
        loadSchoolLessonsSearchParams(searchParams),
    ]);
    const [lessons, schedulingOptions] = await Promise.all([
        getSchoolLessons(uuid, {
            status: 'SCHEDULED',
            term: 'today',
            limit: pagination.limit,
            offset: pagination.offset,
        }),
        getSchoolLessonSchedulingOptions(uuid),
    ]);
    const groupedLessons = groupLessonsByDay(lessons.items);

    return (
        <UpcomingLessons
            schoolUuid={uuid}
            groupedLessons={groupedLessons}
            totalCount={lessons.totalCount}
            emptyMessage="Brak zaplanowanych lekcji na dziś."
            showFilters={false}
            schedulingOptions={schedulingOptions}
        />
    );
}
