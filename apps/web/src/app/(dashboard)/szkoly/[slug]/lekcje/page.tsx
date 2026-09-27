import { getWorkDay } from '@/app/(dashboard)/strona-glowna/lib/work-day-api';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrForbidden, isSchoolAreaDenied } from '../lib/access';
import { getSchoolLessons } from '../lib/api/school';
import { SchoolAreaForbidden } from '../shared/components/SchoolAreaForbidden';
import {
    canAccessLessonSettlements,
    canAccessOutstandingDocs,
} from '../shared/lib/school-area-navigation';
import { LessonsOverview } from './components/LessonsOverview';

export const metadata = privatePageMetadata(
    'Jazdy w szkole',
    'Zarządzaj lekcjami praktycznymi, grafikiem i dokumentacją jazd.',
);
interface LessonsPageProps {
    params: Promise<{ slug: string }>;
}

const LessonsPage = async ({ params }: LessonsPageProps) => {
    const { slug } = await params;
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['lessons:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                titleAs="h2"
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }
    const { schoolDetails } = access;
    const showSettlements = canAccessLessonSettlements(schoolDetails);
    const showDocumentation = canAccessOutstandingDocs(schoolDetails);

    const [upcomingLessons, todayLessons, tomorrowLessons, historyLessons] =
        await Promise.all([
            getSchoolLessons(slug, {
                status: 'SCHEDULED',
                scope: 'upcoming',
                limit: 1,
                offset: 0,
            }),
            getSchoolLessons(slug, {
                status: 'SCHEDULED',
                term: 'today',
                limit: 1,
                offset: 0,
            }),
            getSchoolLessons(slug, {
                status: 'SCHEDULED',
                term: 'tomorrow',
                limit: 1,
                offset: 0,
            }),
            getSchoolLessons(slug, {
                status: ['SCHEDULED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'],
                scope: 'past',
                limit: 1,
                offset: 0,
            }),
        ]);

    const settlementLessons = showSettlements
        ? await getSchoolLessons(slug, {
              scope: 'settlement',
              limit: 1,
              offset: 0,
          })
        : { totalCount: 0 };

    // The same numbers as the home screen's badge, from the same selector.
    const workDay = showDocumentation
        ? (await getWorkDay()).find((entry) => entry.schoolSlug === slug)
        : undefined;

    return (
        <LessonsOverview
            schoolSlug={slug}
            counts={{
                upcoming: upcomingLessons.totalCount,
                today: todayLessons.totalCount,
                tomorrow: tomorrowLessons.totalCount,
                settlements: settlementLessons.totalCount,
                history: historyLessons.totalCount,
            }}
            showSettlements={showSettlements}
            documentation={
                workDay
                    ? {
                          outstanding: workDay.outstandingDocumentation,
                          overdue: workDay.overdueDocumentation,
                      }
                    : null
            }
        />
    );
};

export default LessonsPage;
