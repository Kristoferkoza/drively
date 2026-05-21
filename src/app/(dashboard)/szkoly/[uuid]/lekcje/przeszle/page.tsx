import { getSchoolLessons } from '../../lib/api';
import { UpcomingLessons } from '../nadchodzace/components/UpcomingLessons';
import { groupPastLessonsByDay } from '../nadchodzace/lib/utils';

export default async function PastLessonsPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const lessons = await getSchoolLessons(uuid, {
        status: ['COMPLETED', 'CANCELLED'],
        scope: 'past',
        limit: 100,
    });
    const groupedLessons = groupPastLessonsByDay(lessons);

    return (
        <UpcomingLessons
            schoolUuid={uuid}
            groupedLessons={groupedLessons}
            emptyMessage="Brak przeszłych lekcji."
            showFilters={false}
        />
    );
}
