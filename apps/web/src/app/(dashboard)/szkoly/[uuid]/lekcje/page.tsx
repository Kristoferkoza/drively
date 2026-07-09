import { privatePageMetadata } from '@/lib/seo/metadata';

import { canAccessLessonSettlements } from '../_shared/lib/schoolAreaNavigation';
import { getSchoolAccessOrNotFound } from '../lib/access';
import { getSchoolLessons } from '../lib/api';
import { LessonsOverview } from './components/LessonsOverview';

export const metadata = privatePageMetadata(
    'Jazdy w szkole',
    'Zarządzaj lekcjami praktycznymi, grafikiem i dokumentacją jazd.',
);
interface LessonsPageProps {
    params: Promise<{ uuid: string }>;
}

const LessonsPage = async ({ params }: LessonsPageProps) => {
    const { uuid } = await params;
    const { schoolDetails } = await getSchoolAccessOrNotFound(uuid, {
        requireGroupsAny: ['lessonView'],
    });
    const permissions = schoolDetails.permissions;
    const showSettlements = canAccessLessonSettlements(permissions);

    const [upcomingLessons, todayLessons, tomorrowLessons, historyLessons] =
        await Promise.all([
            getSchoolLessons(uuid, {
                status: 'SCHEDULED',
                scope: 'upcoming',
                limit: 1,
                offset: 0,
            }),
            getSchoolLessons(uuid, {
                status: 'SCHEDULED',
                term: 'today',
                limit: 1,
                offset: 0,
            }),
            getSchoolLessons(uuid, {
                status: 'SCHEDULED',
                term: 'tomorrow',
                limit: 1,
                offset: 0,
            }),
            getSchoolLessons(uuid, {
                status: ['SCHEDULED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'],
                scope: 'past',
                limit: 1,
                offset: 0,
            }),
        ]);

    const settlementLessons = showSettlements
        ? await getSchoolLessons(uuid, {
              status: 'SCHEDULED',
              scope: 'past',
              limit: 1,
              offset: 0,
          })
        : { totalCount: 0 };

    return (
        <LessonsOverview
            schoolUuid={uuid}
            counts={{
                upcoming: upcomingLessons.totalCount,
                today: todayLessons.totalCount,
                tomorrow: tomorrowLessons.totalCount,
                settlements: settlementLessons.totalCount,
                history: historyLessons.totalCount,
            }}
            showSettlements={showSettlements}
        />
    );
};

export default LessonsPage;
