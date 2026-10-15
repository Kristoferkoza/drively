import type { SearchParams } from 'nuqs/server';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import {
    getSchoolLessonSchedulingOptions,
    getSchoolLessons,
} from '../../lib/api/school';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { canAccessLessonTab } from '../../shared/lib/school-area-navigation';
import { loadSchoolLessonsSearchParams } from '../lib/searchParams';
import { UpcomingLessons } from '../nadchodzace/components/UpcomingLessons';
import { groupPastLessonsByDay } from '../nadchodzace/lib/utils';

export const metadata = privatePageMetadata(
    'Jazdy do potwierdzenia',
    'Potwierdzaj odbyte jazdy albo nieobecność kursanta.',
);
interface LessonSettlementsPageProps {
    params: Promise<{ slug: string }>;
    searchParams: Promise<SearchParams>;
}

const LessonSettlementsPage = async ({
    params,
    searchParams,
}: LessonSettlementsPageProps) => {
    const [{ slug }, pagination] = await Promise.all([
        params,
        loadSchoolLessonsSearchParams(searchParams),
    ]);
    const { schoolDetails } = await getSchoolAccessOrNotFound(slug);

    if (!canAccessLessonTab(schoolDetails, 'settlements')) {
        return (
            <SchoolAreaForbidden
                titleAs="h2"
                schoolSlug={slug}
                denied="tab:operations:lesson-settlements"
            />
        );
    }

    const [lessons, schedulingOptions] = await Promise.all([
        getSchoolLessons(slug, {
            scope: 'settlement',
            limit: pagination.limit,
            offset: pagination.offset,
        }),
        getSchoolLessonSchedulingOptions(slug),
    ]);
    const groupedLessons = groupPastLessonsByDay(lessons.items);

    return (
        <UpcomingLessons
            schoolSlug={slug}
            groupedLessons={groupedLessons}
            totalCount={lessons.totalCount}
            emptyMessage="Brak jazd do potwierdzenia."
            showFilters={false}
            highlightedLessonUuid={pagination.jazda}
            schedulingOptions={schedulingOptions}
        />
    );
};

export default LessonSettlementsPage;
