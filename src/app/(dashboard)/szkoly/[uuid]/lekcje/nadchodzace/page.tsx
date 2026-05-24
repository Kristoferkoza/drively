import { getSchoolLessons, getSchoolLessonSchedulingOptions } from '../../lib/api';
import { UpcomingLessons } from './components/UpcomingLessons';
import { groupUpcomingLessonsByDay } from './lib/utils';

interface UpcomingLessonsPageProps {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<{
        szukaj?: string;
        termin?: string;
        kategoria?: string;
    }>;
}

export default async function UpcomingLessonsPage({
    params,
    searchParams,
}: UpcomingLessonsPageProps) {
    const [{ uuid }, filters] = await Promise.all([params, searchParams]);
    const [lessons, schedulingOptions] = await Promise.all([
        getSchoolLessons(uuid, {
            status: 'SCHEDULED',
            scope: 'upcoming',
            search: filters.szukaj,
            term: filters.termin,
            category: filters.kategoria,
            limit: 100,
        }),
        getSchoolLessonSchedulingOptions(uuid),
    ]);
    const groupedLessons = groupUpcomingLessonsByDay(lessons);

    return (
        <UpcomingLessons
            schoolUuid={uuid}
            groupedLessons={groupedLessons}
            schedulingOptions={schedulingOptions}
        />
    );
}
